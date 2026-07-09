/**
 * Normalize an email for auth: lowercase, and drop everything that isn't a
 * printable ASCII character. Emails are ASCII-only, so this reliably removes
 * spaces and the zero-width / invisible characters that keyboards or autofill
 * sometimes insert — a common cause of a spurious "auth/invalid-email" on an
 * address that looks perfectly fine.
 */
export function normalizeEmail(raw: string): string {
  // Keep only visible ASCII (0x21–0x7E): letters, digits, @ . _ + - etc.
  return raw.replace(/[^\x21-\x7E]/g, '').toLowerCase()
}
