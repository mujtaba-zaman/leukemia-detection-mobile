import { useCallback, useState } from 'react'
import { Alert, Pressable, StyleSheet, Switch, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/components/Screen'
import { GlassCard } from '@/components/GlassCard'
import { Button } from '@/components/Button'
import { PageHeader, Banner } from '@/components/ui'
import { ProfileHeader } from '@/components/ProfileHeader'
import { deleteUser, fetchAllUsers, updateUserRole, updateUserStatus } from '@/services/userService'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/theme/ThemeContext'
import { userInitials } from '@/utils/userDisplay'
import { isSuperAdmin } from '@/constants/admins'
import { radius } from '@/theme/colors'
import type { UserProfile, UserRole, UserStatus } from '@/types'

function normalizeStatus(s: UserStatus | undefined): UserStatus {
  return s === 'pending' || s === 'rejected' || s === 'removed' ? s : 'approved'
}

/** Inline user/admin segmented toggle. */
function RoleToggle({
  value,
  disabled,
  onChange,
}: {
  value: UserRole
  disabled?: boolean
  onChange: (r: UserRole) => void
}) {
  const { colors } = useTheme()
  const options: UserRole[] = ['user', 'admin']
  return (
    <View style={[styles.toggle, { backgroundColor: colors.pageSecondary, borderColor: colors.cardBorder, opacity: disabled ? 0.5 : 1 }]}>
      {options.map((opt) => {
        const active = value === opt
        return (
          <Pressable
            key={opt}
            disabled={disabled || active}
            onPress={() => onChange(opt)}
            style={[styles.toggleItem, active && { backgroundColor: colors.navActiveBg }]}
          >
            {opt === 'admin' ? (
              <Ionicons name="shield-checkmark" size={13} color={active ? colors.navActiveText : colors.textMuted} />
            ) : (
              <Ionicons name="person" size={13} color={active ? colors.navActiveText : colors.textMuted} />
            )}
            <Text style={[styles.toggleText, { color: active ? colors.navActiveText : colors.textMuted }]}>{opt}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export default function AdminUsers() {
  const { colors, theme, toggleTheme } = useTheme()
  const { user: authUser, logout } = useAuth()
  const router = useRouter()
  const [rows, setRows] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)
  const [updating, setUpdating] = useState<string | null>(null)

  const load = useCallback(async () => {
    setErr(null)
    try {
      const list = await fetchAllUsers()
      list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))
      setRows(list)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  async function handleRoleChange(uid: string, next: UserRole) {
    setUpdating(uid)
    setErr(null)
    try {
      await updateUserRole(uid, next)
      setRows((prev) => prev.map((r) => (r.id === uid || r.uid === uid ? { ...r, role: next } : r)))
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not update role')
    } finally {
      setUpdating(null)
    }
  }

  async function handleStatusChange(uid: string, status: UserStatus) {
    setUpdating(uid)
    setErr(null)
    try {
      await updateUserStatus(uid, status)
      setRows((prev) => prev.map((r) => (r.id === uid || r.uid === uid ? { ...r, status } : r)))
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not update status')
    } finally {
      setUpdating(null)
    }
  }

  async function performDelete(uid: string) {
    setUpdating(uid)
    setErr(null)
    try {
      await deleteUser(uid)
      // Soft-delete: keep the row but mark it removed.
      setRows((prev) => prev.map((r) => (r.id === uid || r.uid === uid ? { ...r, status: 'removed' } : r)))
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not remove user')
    } finally {
      setUpdating(null)
    }
  }

  function handleDelete(uid: string, email: string, name: string) {
    if (isSuperAdmin(email)) return
    const label = name || email || 'this user'
    Alert.alert(
      'Remove user',
      `Remove ${label}? They will be blocked from signing in. You can restore them later, but their email cannot be reused for a new account.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => void performDelete(uid) },
      ],
    )
  }

  const pendingCount = rows.filter((r) => normalizeStatus(r.status) === 'pending').length

  return (
    <Screen refreshing={loading} onRefresh={load}>
      <PageHeader title="User management" subtitle="Change roles between user and admin" />

      {/* Signed-in admin identity + quick actions */}
      <GlassCard>
        <ProfileHeader />
        <View style={styles.adminActions}>
          <Button
            variant="secondary"
            onPress={() => router.replace('/(app)/dashboard')}
            icon={<Ionicons name="swap-horizontal-outline" size={18} color={colors.text} />}
            style={styles.flex1}
          >
            User view
          </Button>
          <Button
            variant="danger"
            onPress={logout}
            icon={<Ionicons name="log-out-outline" size={18} color={colors.dangerText} />}
            style={styles.flex1}
          >
            Sign out
          </Button>
        </View>
        <View style={[styles.rowBetween, styles.themeRow, { borderTopColor: colors.cardBorder }]}>
          <View style={styles.rowLeft}>
            <Ionicons name={theme === 'dark' ? 'moon' : 'sunny'} size={18} color={colors.accent} />
            <Text style={{ color: colors.text, fontSize: 14 }}>Dark mode</Text>
          </View>
          <Switch value={theme === 'dark'} onValueChange={toggleTheme} trackColor={{ true: colors.accent, false: colors.cardBorder }} thumbColor="#ffffff" />
        </View>
      </GlassCard>

      {err ? <Banner>{err}</Banner> : null}

      {pendingCount > 0 ? (
        <View style={[styles.pendingBanner, { backgroundColor: colors.navActiveBg, borderColor: colors.accent + '55' }]}>
          <Ionicons name="time-outline" size={16} color={colors.accent} />
          <Text style={{ color: colors.text, fontSize: 13, flex: 1 }}>
            {pendingCount} {pendingCount === 1 ? 'account is' : 'accounts are'} awaiting approval
          </Text>
        </View>
      ) : null}

      <Text style={[styles.listLabel, { color: colors.textMuted }]}>ALL USERS · {rows.length}</Text>
      <View style={{ gap: 12 }}>
        {rows.map((row) => {
          const uid = row.uid || row.id
          const role: UserRole = row.role === 'admin' ? 'admin' : 'user'
          const status = normalizeStatus(row.status)
          const isSelf = authUser?.uid === uid
          const busy = updating === uid
          const protectedAdmin = isSuperAdmin(row.email)
          return (
            <GlassCard key={uid}>
              <View style={styles.userRow}>
                <View style={[styles.avatar, { backgroundColor: colors.navActiveBg }]}>
                  <Text style={[styles.initials, { color: colors.navActiveText }]}>
                    {userInitials(row.name || '', row.email || '')}
                  </Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
                    {row.name || '—'} {isSelf ? <Text style={{ color: colors.textMuted, fontWeight: '400' }}>(you)</Text> : null}
                  </Text>
                  <Text style={[styles.email, { color: colors.textMuted }]} numberOfLines={1}>
                    {row.email || '—'}
                  </Text>
                </View>
                <StatusBadge status={status} />
              </View>

              {protectedAdmin ? (
                <View style={[styles.protectedRow, { borderColor: colors.cardBorder }]}>
                  <Ionicons name="lock-closed" size={14} color={colors.textMuted} />
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>Protected admin — cannot be changed or removed</Text>
                </View>
              ) : status === 'removed' ? (
                <View style={styles.actionRow}>
                  <Button
                    onPress={() => handleStatusChange(uid, 'approved')}
                    disabled={busy}
                    icon={<Ionicons name="refresh" size={16} color={colors.btnPrimaryText} />}
                    style={styles.flex1}
                  >
                    Restore user
                  </Button>
                </View>
              ) : (
                <>
                  {status !== 'approved' ? (
                    <View style={styles.actionRow}>
                      <Button
                        onPress={() => handleStatusChange(uid, 'approved')}
                        disabled={busy}
                        icon={<Ionicons name="checkmark" size={16} color={colors.btnPrimaryText} />}
                        style={styles.flex1}
                      >
                        Approve
                      </Button>
                      {status === 'pending' ? (
                        <Button
                          variant="danger"
                          onPress={() => handleStatusChange(uid, 'rejected')}
                          disabled={busy}
                          icon={<Ionicons name="close" size={16} color={colors.dangerText} />}
                          style={styles.flex1}
                        >
                          Reject
                        </Button>
                      ) : null}
                    </View>
                  ) : null}

                  <View style={{ marginTop: 12 }}>
                    <RoleToggle value={role} disabled={busy} onChange={(r) => handleRoleChange(uid, r)} />
                  </View>

                  {!isSelf ? (
                    <Pressable
                      onPress={() => handleDelete(uid, row.email || '', row.name || '')}
                      disabled={busy}
                      style={[styles.removeRow, { opacity: busy ? 0.5 : 1 }]}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.dangerText} />
                      <Text style={{ color: colors.dangerText, fontSize: 13, fontWeight: '600' }}>Remove user</Text>
                    </Pressable>
                  ) : null}
                </>
              )}
            </GlassCard>
          )
        })}
      </View>
    </Screen>
  )
}

function StatusBadge({ status }: { status: UserStatus }) {
  const { colors } = useTheme()
  const map = {
    approved: { icon: 'checkmark-circle' as const, color: colors.success, label: 'Approved' },
    pending: { icon: 'time' as const, color: '#f59e0b', label: 'Pending' },
    rejected: { icon: 'close-circle' as const, color: colors.dangerText, label: 'Rejected' },
    removed: { icon: 'trash' as const, color: colors.dangerText, label: 'Removed' },
  }[status]
  return (
    <View style={[styles.badge, { borderColor: map.color + '66', backgroundColor: map.color + '1f' }]}>
      <Ionicons name={map.icon} size={12} color={map.color} />
      <Text style={[styles.badgeText, { color: map.color }]}>{map.label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  adminActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  flex1: { flex: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  themeRow: { marginTop: 16, paddingTop: 14, borderTopWidth: 1 },
  listLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1, marginTop: 20, marginBottom: 10 },
  pendingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  protectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  removeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: { fontSize: 11, fontWeight: '700' },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  avatar: { width: 42, height: 42, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  initials: { fontSize: 14, fontWeight: '800' },
  name: { fontSize: 15, fontWeight: '600' },
  email: { fontSize: 12, marginTop: 2 },
  toggle: { flexDirection: 'row', borderWidth: 1, borderRadius: radius.md, padding: 3, gap: 3 },
  toggleItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: radius.sm },
  toggleText: { fontSize: 13, fontWeight: '600', textTransform: 'capitalize' },
})
