import { useEffect, useState } from 'react'
import { StyleSheet, Switch, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/components/Screen'
import { GlassCard } from '@/components/GlassCard'
import { Button } from '@/components/Button'
import { PageHeader, Field, Banner } from '@/components/ui'
import { ProfileHeader } from '@/components/ProfileHeader'
import { ChangePasswordCard } from '@/components/ChangePasswordCard'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/theme/ThemeContext'
import { useNotificationPref } from '@/hooks/useNotificationPref'

export default function Settings() {
  const { colors, theme, toggleTheme } = useTheme()
  const { user, profile, updateUserProfile, logout } = useAuth()
  const router = useRouter()
  const { enabled: notifs, toggle: toggleNotifs } = useNotificationPref()
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  useEffect(() => {
    setName(profile?.name || user?.displayName || '')
  }, [profile?.name, user?.displayName])

  async function handleSave() {
    setSaving(true)
    setMsg(null)
    try {
      await updateUserProfile(name.trim())
      setMsg({ type: 'ok', text: 'Profile updated.' })
    } catch (e) {
      setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Update failed' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Screen>
      <PageHeader title="Settings" subtitle="Manage your profile and preferences" />

      <GlassCard>
        <ProfileHeader />
      </GlassCard>

      {profile?.role === 'admin' ? (
        <GlassCard style={{ marginTop: 16 }}>
          <Text style={[styles.section, { color: colors.text }]}>Administration</Text>
          <Text style={[styles.hint, { color: colors.textSecondary, marginBottom: 12 }]}>
            You have admin access. Switch to the admin panel to manage users, reports, and activity.
          </Text>
          <Button
            onPress={() => router.replace('/(admin)')}
            icon={<Ionicons name="shield-checkmark-outline" size={18} color={colors.btnPrimaryText} />}
          >
            Go to admin panel
          </Button>
        </GlassCard>
      ) : null}

      <GlassCard style={{ marginTop: 16 }}>
        <Text style={[styles.section, { color: colors.text }]}>User profile</Text>
        <Field
          label="Name"
          value={name}
          onChangeText={setName}
          icon={<Ionicons name="person-outline" size={18} color={colors.textMuted} />}
        />
        <Field
          label="Email"
          value={user?.email ?? ''}
          onChangeText={() => {}}
          editable={false}
          icon={<Ionicons name="mail-outline" size={18} color={colors.textMuted} />}
        />
        <Text style={[styles.hint, { color: colors.textMuted }]}>Email is managed by Firebase Auth</Text>
        {msg ? <Banner type={msg.type === 'ok' ? 'info' : 'error'}>{msg.text}</Banner> : null}
        <Button loading={saving} onPress={handleSave} style={{ marginTop: 4 }}>
          Update profile
        </Button>
      </GlassCard>

      <View style={{ marginTop: 16 }}>
        <ChangePasswordCard />
      </View>

      <GlassCard style={{ marginTop: 16 }}>
        <Text style={[styles.section, { color: colors.text }]}>Preferences</Text>
        <View style={styles.rowBetween}>
          <View style={styles.rowLeft}>
            <Ionicons name="notifications-outline" size={20} color={colors.accent} />
            <Text style={{ color: colors.text, fontSize: 15 }}>Notifications</Text>
          </View>
          <Switch
            value={notifs}
            onValueChange={toggleNotifs}
            trackColor={{ true: colors.accent, false: colors.cardBorder }}
            thumbColor="#ffffff"
          />
        </View>
        <View style={[styles.rowBetween, { marginTop: 16 }]}>
          <View style={styles.rowLeft}>
            <Ionicons name={theme === 'dark' ? 'moon' : 'sunny'} size={20} color={colors.accent} />
            <Text style={{ color: colors.text, fontSize: 15 }}>Dark mode</Text>
          </View>
          <Switch
            value={theme === 'dark'}
            onValueChange={toggleTheme}
            trackColor={{ true: colors.accent, false: colors.cardBorder }}
            thumbColor="#ffffff"
          />
        </View>
      </GlassCard>

      <GlassCard style={{ marginTop: 16 }}>
        <Text style={[styles.section, { color: colors.text }]}>Account</Text>
        <Button
          variant="danger"
          onPress={logout}
          icon={<Ionicons name="log-out-outline" size={18} color={colors.dangerText} />}
        >
          Sign out
        </Button>
      </GlassCard>
    </Screen>
  )
}

const styles = StyleSheet.create({
  section: { fontSize: 16, fontWeight: '700', marginBottom: 14 },
  hint: { fontSize: 12, marginTop: 2, marginBottom: 8 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
})
