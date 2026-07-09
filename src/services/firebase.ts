import { initializeApp, getApps, getApp } from 'firebase/app'
// @ts-expect-error — getReactNativePersistence is exported at runtime but missing from types in some SDK builds.
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth'
import type { Auth } from 'firebase/auth'
import { initializeFirestore, type Firestore } from 'firebase/firestore'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { firebaseConfig, isFirebaseConfigured } from '@/config'

const app = getApps().length ? getApp() : initializeApp(firebaseConfig)

// RN needs AsyncStorage-backed persistence so the session survives app restarts.
let auth: Auth
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  })
} catch {
  // Already initialized (fast refresh) — reuse existing instance.
  auth = getAuth(app)
}

const db: Firestore = initializeFirestore(app, { ignoreUndefinedProperties: true })

export { app, auth, db, isFirebaseConfigured }
