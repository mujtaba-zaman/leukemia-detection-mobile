import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth'
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  type DocumentData,
  type DocumentSnapshot,
} from 'firebase/firestore'
import { auth, db, isFirebaseConfigured } from '@/services/firebase'
import type { UserProfile, UserRole, UserStatus } from '@/types'

interface AuthContextValue {
  user: User | null
  profile: UserProfile | null
  loading: boolean
  error: string | null
  setError: (e: string | null) => void
  isFirebaseConfigured: boolean
  register: (name: string, email: string, password: string) => Promise<UserRole>
  login: (email: string, password: string) => Promise<UserRole>
  logout: () => Promise<void>
  refreshProfile: () => Promise<void>
  updateUserProfile: (name: string) => Promise<void>
  resetPassword: (email: string) => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

/** Thrown on login when the account is not yet approved by an admin. */
export class AccountPendingError extends Error {
  status: 'pending' | 'rejected'
  constructor(status: 'pending' | 'rejected') {
    super(
      status === 'rejected'
        ? 'Your account request was rejected. Please contact the administrator.'
        : 'Your account is awaiting administrator approval. You can sign in once approved.',
    )
    this.name = 'AccountPendingError'
    this.status = status
  }
}

/** Thrown on login when the profile was removed by an admin. */
export class AccountRemovedError extends Error {
  constructor() {
    super('This account has been removed by an administrator. Please contact support.')
    this.name = 'AccountRemovedError'
  }
}

function roleFromData(data: UserProfile | null | undefined): UserRole {
  return data?.role === 'admin' ? 'admin' : 'user'
}

function normalizeStatus(raw: unknown): UserStatus {
  return raw === 'pending' || raw === 'rejected' || raw === 'approved' || raw === 'removed' ? raw : 'approved'
}

function snapshotToProfile(snap: DocumentSnapshot<DocumentData>): UserProfile | null {
  if (!snap.exists()) return null
  const data = snap.data()
  return {
    id: snap.id,
    uid: String(data.uid ?? ''),
    name: String(data.name ?? ''),
    email: String(data.email ?? ''),
    role: data.role === 'admin' ? 'admin' : 'user',
    status: normalizeStatus(data.status),
    createdAt: data.createdAt as UserProfile['createdAt'],
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured)
  const [error, setError] = useState<string | null>(null)

  const loadProfile = useCallback(async (uid: string): Promise<UserRole> => {
    if (!isFirebaseConfigured || !uid || !db) {
      setProfile(null)
      return 'user'
    }
    try {
      const snap = await getDoc(doc(db, 'users', uid))
      const p = snapshotToProfile(snap)
      setProfile(p)
      return roleFromData(p)
    } catch {
      setProfile(null)
      return 'user'
    }
  }, [])

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false)
      return
    }
    const unsub = onAuthStateChanged(auth, async (u) => {
      setError(null)
      setUser(u)
      if (u) await loadProfile(u.uid)
      else setProfile(null)
      setLoading(false)
    })
    return () => unsub()
  }, [loadProfile])

  const register = useCallback(
    async (name: string, email: string, password: string): Promise<UserRole> => {
      setError(null)
      if (!isFirebaseConfigured || !auth || !db) {
        const msg = 'Firebase is not configured. Add your keys to .env.'
        setError(msg)
        throw new Error(msg)
      }
      const cred = await createUserWithEmailAndPassword(auth, email, password)
      await updateProfile(cred.user, { displayName: name })
      await setDoc(doc(db, 'users', cred.user.uid), {
        uid: cred.user.uid,
        name,
        email: email.trim(),
        role: 'user',
        status: 'pending',
        createdAt: serverTimestamp(),
      })
      await setDoc(doc(db, 'activity', `reg_${cred.user.uid}`), {
        type: 'user_registered',
        userId: cred.user.uid,
        userName: name,
        userEmail: email.trim(),
        createdAt: serverTimestamp(),
      })
      // New accounts need admin approval — don't leave them signed in.
      await signOut(auth)
      setProfile(null)
      return 'user'
    },
    [],
  )

  const login = useCallback(
    async (email: string, password: string): Promise<UserRole> => {
      setError(null)
      if (!isFirebaseConfigured || !auth || !db) {
        const msg = 'Firebase is not configured. Add your keys to .env.'
        setError(msg)
        throw new Error(msg)
      }
      const cred = await signInWithEmailAndPassword(auth, email, password)
      // Gate on approval status before granting a session.
      const snap = await getDoc(doc(db, 'users', cred.user.uid))
      const p = snapshotToProfile(snap)
      if (!p || p.status === 'removed') {
        // Profile missing or soft-removed by an admin → deny the session.
        await signOut(auth)
        setProfile(null)
        throw new AccountRemovedError()
      }
      if (p.status === 'pending' || p.status === 'rejected') {
        await signOut(auth)
        setProfile(null)
        throw new AccountPendingError(p.status)
      }
      setProfile(p)
      return roleFromData(p)
    },
    [],
  )

  const logout = useCallback(async () => {
    setError(null)
    if (!isFirebaseConfigured || !auth) return
    await signOut(auth)
    setProfile(null)
  }, [])

  const refreshProfile = useCallback(async () => {
    if (user?.uid) await loadProfile(user.uid)
  }, [user, loadProfile])

  const updateUserProfile = useCallback(
    async (name: string) => {
      if (!user || !isFirebaseConfigured || !auth || !db) return
      await updateProfile(user, { displayName: name })
      await setDoc(doc(db, 'users', user.uid), { name }, { merge: true })
      await loadProfile(user.uid)
    },
    [user, loadProfile],
  )

  const resetPassword = useCallback(async (email: string) => {
    if (!isFirebaseConfigured || !auth) throw new Error('Firebase is not configured.')
    await sendPasswordResetEmail(auth, email.trim())
  }, [])

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const current = auth?.currentUser
      if (!current || !current.email) throw new Error('You must be signed in to change your password.')
      // Firebase requires a recent login to change the password — reauthenticate first.
      const cred = EmailAuthProvider.credential(current.email, currentPassword)
      await reauthenticateWithCredential(current, cred)
      await updatePassword(current, newPassword)
    },
    [],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      error,
      setError,
      isFirebaseConfigured,
      register,
      login,
      logout,
      refreshProfile,
      updateUserProfile,
      resetPassword,
      changePassword,
    }),
    [user, profile, loading, error, register, login, logout, refreshProfile, updateUserProfile, resetPassword, changePassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
