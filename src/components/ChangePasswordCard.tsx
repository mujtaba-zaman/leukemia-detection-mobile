import { useState } from 'react'
import { Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { GlassCard } from '@/components/GlassCard'
import { Button } from '@/components/Button'
import { Field, Banner } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/theme/ThemeContext'
import { formatFirebaseAuthError } from '@/utils/firebaseAuthErrors'

/** Change-password form (reauth + update). Shared by user & admin settings. */
export function ChangePasswordCard() {
  const { colors } = useTheme()
  const { changePassword } = useAuth()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  async function handleSave() {
    setMsg(null)
    if (next.length < 6) {
      setMsg({ type: 'err', text: 'New password must be at least 6 characters.' })
      return
    }
    if (next !== confirm) {
      setMsg({ type: 'err', text: 'New password and confirmation do not match.' })
      return
    }
    setSaving(true)
    try {
      await changePassword(current, next)
      setMsg({ type: 'ok', text: 'Password updated successfully.' })
      setCurrent('')
      setNext('')
      setConfirm('')
    } catch (e) {
      setMsg({ type: 'err', text: formatFirebaseAuthError(e) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <GlassCard>
      <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 14 }}>
        Change password
      </Text>
      <Field
        label="Current password"
        value={current}
        onChangeText={setCurrent}
        placeholder="••••••••"
        secureTextEntry
        autoCapitalize="none"
        icon={<Ionicons name="lock-closed-outline" size={18} color={colors.textMuted} />}
      />
      <Field
        label="New password"
        value={next}
        onChangeText={setNext}
        placeholder="At least 6 characters"
        secureTextEntry
        autoCapitalize="none"
        icon={<Ionicons name="key-outline" size={18} color={colors.textMuted} />}
      />
      <Field
        label="Confirm new password"
        value={confirm}
        onChangeText={setConfirm}
        placeholder="Re-enter new password"
        secureTextEntry
        autoCapitalize="none"
        icon={<Ionicons name="key-outline" size={18} color={colors.textMuted} />}
      />
      {msg ? <Banner type={msg.type === 'ok' ? 'info' : 'error'}>{msg.text}</Banner> : null}
      <Button loading={saving} onPress={handleSave}>
        Update password
      </Button>
    </GlassCard>
  )
}
