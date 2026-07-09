import { createContext, useContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useColorScheme } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { palettes, type ThemeName, type ThemePalette } from './colors'

const STORAGE_KEY = 'lds-theme'

interface ThemeContextValue {
  theme: ThemeName
  colors: ThemePalette
  toggleTheme: () => void
  setTheme: (t: ThemeName) => void
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme()
  // Default to dark (web app's default) until a stored choice loads.
  const [theme, setThemeState] = useState<ThemeName>('dark')
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    let active = true
    AsyncStorage.getItem(STORAGE_KEY)
      .then((v) => {
        if (!active) return
        if (v === 'light' || v === 'dark') setThemeState(v)
        else if (system === 'light' || system === 'dark') setThemeState(system)
        setHydrated(true)
      })
      .catch(() => setHydrated(true))
    return () => {
      active = false
    }
    // Only read the stored value once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const persist = useCallback((t: ThemeName) => {
    setThemeState(t)
    AsyncStorage.setItem(STORAGE_KEY, t).catch(() => {})
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark'
      AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {})
      return next
    })
  }, [])

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, colors: palettes[theme], toggleTheme, setTheme: persist }),
    [theme, toggleTheme, persist],
  )

  // Avoid a theme flash: render children only after hydration decision.
  void hydrated
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
