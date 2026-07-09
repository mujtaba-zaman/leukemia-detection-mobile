/**
 * Protected super-admin accounts. These can never be demoted, rejected, or
 * deleted from the Users screen — they always retain admin access.
 */
export const SUPER_ADMIN_EMAILS = ['syedmujtabaarif@gmail.com', 'minhalzehra@gmail.com'] as const

export function isSuperAdmin(email: string | null | undefined): boolean {
  if (!email) return false
  return SUPER_ADMIN_EMAILS.includes(email.trim().toLowerCase() as (typeof SUPER_ADMIN_EMAILS)[number])
}
