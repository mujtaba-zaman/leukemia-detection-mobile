import { collection, doc, getDocs, updateDoc } from 'firebase/firestore'
import { db } from './firebase'
import type { UserProfile, UserRole, UserStatus } from '@/types'

export async function updateUserRole(targetUid: string, role: UserRole): Promise<void> {
  if (!db) throw new Error('Firestore is not available')
  if (role !== 'user' && role !== 'admin') throw new Error('Invalid role')
  await updateDoc(doc(db, 'users', targetUid), { role })
}

export async function updateUserStatus(targetUid: string, status: UserStatus): Promise<void> {
  if (!db) throw new Error('Firestore is not available')
  if (status !== 'pending' && status !== 'approved' && status !== 'rejected') {
    throw new Error('Invalid status')
  }
  await updateDoc(doc(db, 'users', targetUid), { status })
}

/**
 * Soft-removes a user: marks the profile `status: 'removed'` instead of deleting
 * it. Their login is blocked at the app layer. We keep the doc so the account can
 * be restored and the email stays recognizable — fully deleting the Firebase Auth
 * record would need the server-side Admin SDK, unavailable from the client.
 */
export async function deleteUser(targetUid: string): Promise<void> {
  if (!db) throw new Error('Firestore is not available')
  await updateDoc(doc(db, 'users', targetUid), { status: 'removed' })
}

export async function fetchAllUsers(): Promise<UserProfile[]> {
  if (!db) throw new Error('Firestore is not available')
  const snap = await getDocs(collection(db, 'users'))
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as UserProfile)
}
