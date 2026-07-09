import { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { Link, useRouter } from 'expo-router'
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

export default function Register() {
  const { colors } = useTheme()
  const router = useRouter()
  const { register, setError, error, isFirebaseConfigured } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  async function handleSubmit() {
    setSubmitting(true)
    setError(null)
    try {
      await register(name.trim(), normalizeEmail(email), password)
      // Account created as 'pending' — no session until an admin approves.
      setSubmitted(true)
    } catch (err) {
      setError(formatFirebaseAuthError(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <Screen>
        <View style={styles.logoWrap}>
          <Logo size="auth" />
        </View>
        <GlassCard>
          <View style={{ alignItems: 'center', marginBottom: 12 }}>
            <Ionicons name="hourglass-outline" size={40} color={colors.accent} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Request submitted</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            Your account for {normalizeEmail(email)} has been created and is awaiting administrator approval. You can
            sign in once an admin approves your request.
          </Text>
          <Button fullWidth onPress={() => router.replace('/(auth)/login')}>
            Back to sign in
          </Button>
        </GlassCard>
      </Screen>
    )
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
          <Text style={[styles.title, { color: colors.text }]}>Create account</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            Join Leukemia Detection for AI-assisted imaging review
          </Text>

          {!isFirebaseConfigured && <Banner type="info">Firebase keys are missing. Add them to your .env file.</Banner>}

          <Field
            label="Full name"
            value={name}
            onChangeText={setName}
            placeholder="Dr. Jane Doe"
            autoCapitalize="words"
            icon={<Ionicons name="person-outline" size={18} color={colors.textMuted} />}
          />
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
            placeholder="At least 6 characters"
            secureTextEntry
            autoCapitalize="none"
            icon={<Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />}
          />

          {error ? <Banner>{error}</Banner> : null}

          <Button fullWidth loading={submitting} onPress={handleSubmit}>
            {submitting ? 'Creating account…' : 'Create account'}
          </Button>

          <View style={styles.footer}>
            <Text style={{ color: colors.textSecondary }}>Already have an account? </Text>
            <Link href="/(auth)/login" asChild>
              <Pressable>
                <Text style={{ color: colors.accent, fontWeight: '600' }}>Sign in</Text>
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
  logoWrap: { alignItems: 'center', marginTop: 10, marginBottom: 24 },
  title: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  sub: { fontSize: 14, textAlign: 'center', marginTop: 4, marginBottom: 20 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
})
