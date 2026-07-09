import { useCallback, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { collection, getDocs, limit, orderBy, query, type Timestamp } from 'firebase/firestore'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/components/Screen'
import { GlassCard } from '@/components/GlassCard'
import { PageHeader, Banner } from '@/components/ui'
import { db } from '@/services/firebase'
import { useTheme } from '@/theme/ThemeContext'
import type { ActivityRecord } from '@/types'

function formatDate(ts?: Timestamp): string {
  if (!ts?.toDate) return '—'
  return ts.toDate().toLocaleString()
}

export default function AdminActivity() {
  const { colors } = useTheme()
  const [items, setItems] = useState<ActivityRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!db) {
      setLoading(false)
      return
    }
    setErr(null)
    try {
      const q = query(collection(db, 'activity'), orderBy('createdAt', 'desc'), limit(80))
      const snap = await getDocs(q)
      setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ActivityRecord))
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load activity')
    } finally {
      setLoading(false)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  return (
    <Screen refreshing={loading} onRefresh={load}>
      <PageHeader title="Activity" subtitle="Recent registrations and uploads" />
      {err ? <Banner>{err}</Banner> : null}
      {items.length === 0 && !loading ? (
        <GlassCard>
          <Text style={{ color: colors.textMuted, textAlign: 'center', paddingVertical: 24 }}>No activity yet</Text>
        </GlassCard>
      ) : (
        <View style={{ gap: 10 }}>
          {items.map((ev) => {
            const isReg = ev.type === 'user_registered'
            return (
              <GlassCard key={ev.id} style={styles.card}>
                <View
                  style={[
                    styles.icon,
                    {
                      backgroundColor: isReg ? colors.success + '22' : colors.navActiveBg,
                      borderColor: isReg ? colors.success + '55' : colors.accent + '55',
                    },
                  ]}
                >
                  <Ionicons
                    name={isReg ? 'person-add-outline' : 'image-outline'}
                    size={18}
                    color={isReg ? colors.success : colors.accent}
                  />
                </View>
                <View style={styles.info}>
                  <Text style={[styles.title, { color: colors.text }]}>
                    {isReg
                      ? `User registered: ${ev.userName || ev.userEmail}`
                      : `Image uploaded by ${ev.userName || ev.userEmail}`}
                  </Text>
                  {ev.type === 'image_uploaded' && ev.resultCategory ? (
                    <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 2 }}>
                      Prediction: <Text style={{ color: colors.accent }}>{ev.resultCategory}</Text>
                    </Text>
                  ) : null}
                  <Text style={[styles.date, { color: colors.textMuted }]}>{formatDate(ev.createdAt)}</Text>
                </View>
              </GlassCard>
            )
          })}
        </View>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: 12, padding: 12 },
  icon: { width: 40, height: 40, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, minWidth: 0 },
  title: { fontSize: 14, fontWeight: '600' },
  date: { fontSize: 11, marginTop: 6 },
})
