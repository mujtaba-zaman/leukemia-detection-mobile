/** Maps Firebase Auth errors to concise, actionable messages. */
export function formatFirebaseAuthError(error: unknown): string {
  if (!error) return 'Something went wrong.'
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : ''
  const msg =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error)

  switch (code) {
    case 'auth/invalid-email':
      return 'That email address is not valid.'
    case 'auth/user-disabled':
      return 'This account has been disabled.'
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password.'
    case 'auth/email-already-in-use':
      return 'This email is already registered. If your account was removed, please contact the administrator to restore it (a removed email cannot be reused).'
    case 'auth/weak-password':
      return 'Password is too weak (use at least 6 characters).'
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait and try again.'
  }

  if (
    code === 'auth/configuration-not-found' ||
    code === 'auth/invalid-api-key' ||
    msg.includes('CONFIGURATION_NOT_FOUND')
  ) {
    return 'Firebase Authentication is not set up for this project. Enable Email/Password sign-in in the Firebase Console and verify your .env keys.'
  }

  return msg || 'Authentication failed.'
}
