import 'react-native-gesture-handler'
import { useEffect } from 'react'
import { Slot, useRouter, useSegments } from 'expo-router'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { ThemeProvider, useTheme } from '@/theme/ThemeContext'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { FullScreenLoader } from '@/components/ui'

/** Redirects based on auth state + role. Runs inside the router tree. */
function AuthGate() {
  const { user, profile, loading } = useAuth()
  const segments = useSegments()
  const router = useRouter()

  useEffect(() => {
    if (loading) return
    const group = segments[0] as string | undefined // '(auth)' | '(app)' | '(admin)' | undefined
    const inAuth = group === '(auth)'

    if (!user) {
      if (!inAuth) router.replace('/(auth)/login')
      return
    }

    const isAdmin = profile?.role === 'admin'

    // Signed in but sitting on an auth screen or the bare index → send home.
    if (inAuth || !group) {
      router.replace(isAdmin ? '/(admin)' : '/(app)/dashboard')
      return
    }

    // A plain user must never see the admin section (admins may visit the user view).
    if (group === '(admin)' && !isAdmin) {
      router.replace('/(app)/dashboard')
    }
  }, [user, profile?.role, loading, segments, router])

  if (loading) return <FullScreenLoader label="Loading…" />
  return <Slot />
}

function ThemedStatusBar() {
  const { theme } = useTheme()
  return <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <ThemedStatusBar />
            <AuthGate />
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
