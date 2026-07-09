import { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { Link } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/components/Screen'
import { GlassCard } from '@/components/GlassCard'
import { Button } from '@/components/Button'
import { Field, Banner } from '@/components/ui'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/theme/ThemeContext'
import { formatFirebaseAuthError } from '@/utils/firebaseAuthErrors'
import { normalizeEmail } from '@/utils/email'

export default function Login() {
  const { colors } = useTheme()
  const { login, resetPassword, setError, error, isFirebaseConfigured } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [resetting, setResetting] = useState(false)

  async function handleSubmit() {
    setSubmitting(true)
    setError(null)
    setNotice(null)
    try {
      await login(normalizeEmail(email), password)
      // AuthGate handles navigation after state updates.
    } catch (err) {
      // These already carry a user-facing message.
      if (err instanceof Error && (err.name === 'AccountPendingError' || err.name === 'AccountRemovedError')) {
        setError(err.message)
      } else {
        setError(formatFirebaseAuthError(err))
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleForgotPassword() {
    setError(null)
    setNotice(null)
    const cleanEmail = normalizeEmail(email)
    if (!cleanEmail) {
      setError('Enter your email above first, then tap “Forgot password?”.')
      return
    }
    setResetting(true)
    try {
      await resetPassword(cleanEmail)
      setNotice(`Password reset link sent to ${cleanEmail}. Check your inbox (and spam).`)
    } catch (err) {
      setError(formatFirebaseAuthError(err))
    } finally {
      setResetting(false)
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.toggleRow}>
          <ThemeToggle />
        </View>
        <View style={styles.logoWrap}>
          <Logo size="auth" />
        </View>
        <GlassCard>
          <Text style={[styles.title, { color: colors.text }]}>Welcome back</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            Sign in to Leukemia Detection to continue analysis
          </Text>

          {!isFirebaseConfigured && (
            <Banner type="info">Firebase keys are missing. Add them to your .env file.</Banner>
          )}

          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@hospital.org"
            keyboardType="email-address"
            autoCapitalize="none"
            icon={<Ionicons name="mail-outline" size={18} color={colors.textMuted} />}
          />
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            secureTextEntry
            autoCapitalize="none"
            icon={<Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />}
          />

          <Pressable
            onPress={handleForgotPassword}
            disabled={resetting}
            style={styles.forgotRow}
          >
            <Text style={[styles.forgotText, { color: colors.accent }]}>
              {resetting ? 'Sending reset link…' : 'Forgot password?'}
            </Text>
          </Pressable>

          {notice ? <Banner type="info">{notice}</Banner> : null}
          {error ? <Banner>{error}</Banner> : null}

          <Button fullWidth loading={submitting} onPress={handleSubmit}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </Button>

          <View style={styles.footer}>
            <Text style={{ color: colors.textSecondary }}>No account? </Text>
            <Link href="/(auth)/register" asChild>
              <Pressable>
                <Text style={{ color: colors.accent, fontWeight: '600' }}>Register</Text>
              </Pressable>
            </Link>
          </View>
        </GlassCard>
      </KeyboardAvoidingView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  toggleRow: { alignItems: 'flex-end', marginTop: 4 },
  logoWrap: { alignItems: 'center', marginTop: 12, marginBottom: 28 },
  forgotRow: { alignSelf: 'flex-end', marginTop: -6, marginBottom: 8, paddingVertical: 4 },
  forgotText: { fontSize: 13, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  sub: { fontSize: 14, textAlign: 'center', marginTop: 4, marginBottom: 20 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
})
