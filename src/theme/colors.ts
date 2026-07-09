/**
 * Theme tokens ported 1:1 from the web app's CSS variables (src/index.css).
 * Dark = default (charcoal + cyan/violet). Light = white + medical red.
 * Keys mirror the `--ld-*` custom properties so screens read the same names.
 */

export interface ThemePalette {
  page: string
  pageSecondary: string
  navbar: string
  surface: string
  card: string
  cardHover: string
  cardBorder: string
  text: string
  textSecondary: string
  textMuted: string
  accent: string
  accentSecondary: string
  success: string
  btnPrimary: string
  btnPrimaryHover: string
  btnPrimaryText: string
  btnSecondary: string
  btnSecondaryHover: string
  btnSecondaryText: string
  inputBg: string
  inputBorder: string
  inputFocus: string
  navActiveBg: string
  navActiveText: string
  navHoverBg: string
  chartGrid: string
  chartAxis: string
  tooltipBg: string
  tooltipBorder: string
  barStart: string
  barEnd: string
  lineChart: string
  lineDot: string
  glow1: string
  glow2: string
  tableHeadBg: string
  tableRowBorder: string
  tableRowHover: string
  dangerBorder: string
  dangerBg: string
  dangerText: string
  /** Gradient stops for the primary CTA (dark = cyan→violet). */
  primaryGradient: [string, string]
}

export const darkPalette: ThemePalette = {
  page: '#181818',
  pageSecondary: '#222222',
  navbar: '#1e1e1e',
  surface: '#222222',
  card: '#2b2b2b',
  cardHover: '#353535',
  cardBorder: '#4a4a4a',
  text: '#ffffff',
  textSecondary: '#d1d5db',
  textMuted: '#9ca3af',
  accent: '#00c2ff',
  accentSecondary: '#8b5cf6',
  success: '#10b981',
  btnPrimary: '#00c2ff',
  btnPrimaryHover: '#47d4ff',
  btnPrimaryText: '#ffffff',
  btnSecondary: 'rgba(255,255,255,0.06)',
  btnSecondaryHover: 'rgba(255,255,255,0.10)',
  btnSecondaryText: '#ffffff',
  inputBg: '#2b2b2b',
  inputBorder: '#4a4a4a',
  inputFocus: '#00c2ff',
  navActiveBg: 'rgba(0,194,255,0.12)',
  navActiveText: '#00c2ff',
  navHoverBg: 'rgba(255,255,255,0.06)',
  chartGrid: 'rgba(156,163,175,0.12)',
  chartAxis: '#d1d5db',
  tooltipBg: 'rgba(43,43,43,0.98)',
  tooltipBorder: '#4a4a4a',
  barStart: '#00c2ff',
  barEnd: '#8b5cf6',
  lineChart: '#00c2ff',
  lineDot: '#a78bfa',
  glow1: 'rgba(0,194,255,0.10)',
  glow2: 'rgba(139,92,246,0.08)',
  tableHeadBg: 'rgba(255,255,255,0.05)',
  tableRowBorder: 'rgba(74,74,74,0.85)',
  tableRowHover: 'rgba(255,255,255,0.04)',
  dangerBorder: 'rgba(230,57,70,0.55)',
  dangerBg: 'rgba(230,57,70,0.12)',
  dangerText: '#fecdd3',
  primaryGradient: ['#00C2FF', '#8B5CF6'],
}

export const lightPalette: ThemePalette = {
  page: '#ffffff',
  pageSecondary: '#f8fafc',
  navbar: '#f8fafc',
  surface: '#f8fafc',
  card: '#ffffff',
  cardHover: '#f8fafc',
  cardBorder: '#e5e7eb',
  text: '#1f2937',
  textSecondary: '#6b7280',
  textMuted: '#9ca3af',
  accent: '#c1121f',
  accentSecondary: '#dc2626',
  success: '#10b981',
  btnPrimary: '#c1121f',
  btnPrimaryHover: '#9b0f18',
  btnPrimaryText: '#ffffff',
  btnSecondary: '#d1d5db',
  btnSecondaryHover: '#9ca3af',
  btnSecondaryText: '#1f2937',
  inputBg: '#ffffff',
  inputBorder: '#d1d5db',
  inputFocus: '#c1121f',
  navActiveBg: 'rgba(193,18,31,0.12)',
  navActiveText: '#9b0f18',
  navHoverBg: 'rgba(15,23,42,0.06)',
  chartGrid: 'rgba(107,114,128,0.22)',
  chartAxis: '#6b7280',
  tooltipBg: '#ffffff',
  tooltipBorder: '#e5e7eb',
  barStart: '#c1121f',
  barEnd: '#9b0f18',
  lineChart: '#c1121f',
  lineDot: '#dc2626',
  glow1: 'rgba(193,18,31,0.08)',
  glow2: 'rgba(59,130,246,0.06)',
  tableHeadBg: '#f8fafc',
  tableRowBorder: '#e5e7eb',
  tableRowHover: 'rgba(15,23,42,0.04)',
  dangerBorder: '#fecaca',
  dangerBg: '#fef2f2',
  dangerText: '#991b1b',
  primaryGradient: ['#c1121f', '#9b0f18'],
}

export type ThemeName = 'light' | 'dark'

export const palettes: Record<ThemeName, ThemePalette> = {
  dark: darkPalette,
  light: lightPalette,
}

/** Per-class colors for charts (matches web AdminDashboard PIE_COLORS). */
export const CLASS_COLORS: Record<string, string> = {
  ALL: '#00F5FF',
  AML: '#8B5CF6',
  CLL: '#3B82F6',
  CML: '#F59E0B',
  Healthy: '#10B981',
}

/** Shared spacing / radius scale so screens stay consistent. */
export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 9999 }
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 }
