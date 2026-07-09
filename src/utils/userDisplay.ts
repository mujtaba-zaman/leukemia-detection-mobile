/** Two-letter initials: first + last word, or first two chars. */
export function userInitials(name: string, email: string): string {
  const n = name.trim()
  if (n) {
    const parts = n.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    }
    return n.slice(0, 2).toUpperCase()
  }
  const e = email.trim()
  return e.length >= 2 ? e.slice(0, 2).toUpperCase() : '?'
}

/** e.g. "John Doe" → "John D." */
export function shortDisplayName(name: string, email: string): string {
  const n = name.trim()
  if (n) {
    const parts = n.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return `${parts[0]} ${parts[1][0]}.`
    }
    return parts[0].length > 14 ? `${parts[0].slice(0, 12)}…` : parts[0]
  }
  return email.split('@')[0] || 'User'
}
