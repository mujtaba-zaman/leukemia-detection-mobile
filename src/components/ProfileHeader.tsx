import { StyleSheet, Text, View } from 'react-native'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/theme/ThemeContext'
import { userInitials } from '@/utils/userDisplay'
import { radius } from '@/theme/colors'

/** Avatar (initials) + full name + email, mirrors the web SidebarUserMenu identity block. */
export function ProfileHeader() {
  const { colors } = useTheme()
  const { user, profile } = useAuth()
  const name = profile?.name || user?.displayName || ''
  const email = user?.email || profile?.email || ''
  const initials = userInitials(name, email)
  const role = profile?.role

  return (
    <View style={styles.row}>
      <View style={[styles.avatar, { backgroundColor: colors.navActiveBg }]}>
        <Text style={[styles.initials, { color: colors.navActiveText }]}>{initials}</Text>
      </View>
      <View style={styles.info}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
          {name || 'User'}
        </Text>
        <Text style={[styles.email, { color: colors.textSecondary }]} numberOfLines={1}>
          {email}
        </Text>
      </View>
      {role ? (
        <View style={[styles.roleBadge, { backgroundColor: colors.pageSecondary, borderColor: colors.cardBorder }]}>
          <Text style={[styles.roleText, { color: role === 'admin' ? colors.accent : colors.textMuted }]}>{role}</Text>
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
  info: { flex: 1, minWidth: 0 },
  name: { fontSize: 16, fontWeight: '700' },
  email: { fontSize: 13, marginTop: 2 },
  roleBadge: { borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 4 },
  roleText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
})
