/**
 * Runtime config from Expo public env vars (EXPO_PUBLIC_*, see .env).
 * These are inlined at build time and safe for client use.
 */

export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
}

export const isFirebaseConfigured = Object.values(firebaseConfig).every((v) => !!v)

/** Base URL of the FastAPI backend, e.g. http://192.168.1.10:8000 (LAN IP for a phone). */
function normalizeBackendUrl(raw: string): string {
  const t = raw.trim().replace(/\/$/, '')
  if (!t) return ''
  // Tolerate a bare "host:port" (no scheme) in .env → default to http://.
  if (!/^https?:\/\//i.test(t)) return `http://${t}`
  return t
}
export const BACKEND_URL = normalizeBackendUrl(process.env.EXPO_PUBLIC_BACKEND_URL ?? '')

/**
 * Repoint a stored backend image URL at the host we can actually reach right now.
 *
 * Two problems this solves:
 *  1. The FastAPI /upload & /predict endpoints build absolute URLs from
 *     API_PUBLIC_URL, which defaults to `http://localhost:8000` — "localhost" on
 *     a phone points at the phone itself.
 *  2. Each report saves the LAN IP that was current when it ran. On DHCP the
 *     PC's IP changes (e.g. 192.168.1.8 → .47), so older reports point at an IP
 *     that's no longer reachable.
 *
 * So: for any URL whose path is served by our backend (/uploads or /outputs),
 * swap the host for the current BACKEND_URL host. External URLs (e.g. the demo
 * Unsplash placeholder) are left untouched.
 */
export function rewriteBackendHost(url: string): string {
  if (!url || !BACKEND_URL) return url
  // Records saved from the web dev-proxy store bare relative paths ("/outputs/x.jpg").
  if (url.startsWith('/uploads') || url.startsWith('/outputs')) {
    return `${BACKEND_URL}${url}`
  }
  try {
    const u = new URL(url)
    const isBackendPath = u.pathname.startsWith('/uploads') || u.pathname.startsWith('/outputs')
    const isLocalHost = u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '0.0.0.0'
    if (isBackendPath || isLocalHost) {
      const base = new URL(BACKEND_URL)
      u.protocol = base.protocol
      u.host = base.host // host includes port
      return u.toString()
    }
  } catch {
    /* not an absolute URL — leave as-is */
  }
  return url
}

/** POST multipart `file` → predict. Empty => local mock classifier. */
export const PREDICTION_API_URL = BACKEND_URL ? `${BACKEND_URL}/predict` : ''

/** POST multipart `file` → { url }. Empty => demo placeholder / local uri. */
export const IMAGE_UPLOAD_API_URL = BACKEND_URL ? `${BACKEND_URL}/upload` : ''

export const DEMO_IMAGE_URL =
  process.env.EXPO_PUBLIC_DEMO_IMAGE_URL ||
  'https://images.unsplash.com/photo-1576086213369-97a306d36557?w=800&q=80'
