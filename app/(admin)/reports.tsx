import { useCallback, useState } from 'react'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { collection, getDocs, limit, orderBy, query, type Timestamp } from 'firebase/firestore'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/components/Screen'
import { GlassCard } from '@/components/GlassCard'
import { PageHeader, Pill, Banner } from '@/components/ui'
import { db } from '@/services/firebase'
import { useTheme } from '@/theme/ThemeContext'
import { rewriteBackendHost } from '@/config'
import type { UploadFirestoreRow } from '@/types'

function formatDate(ts?: Timestamp): string {
  if (!ts?.toDate) return '—'
  return ts.toDate().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function AdminReports() {
  const { colors } = useTheme()
  const router = useRouter()
  const [rows, setRows] = useState<UploadFirestoreRow[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!db) {
      setLoading(false)
      return
    }
    setErr(null)
    try {
      const q = query(collection(db, 'uploads'), orderBy('createdAt', 'desc'), limit(200))
      const snap = await getDocs(q)
      setRows(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as UploadFirestoreRow))
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load reports')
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
      <PageHeader title="Reports" subtitle="All uploads across users" />
      {err ? <Banner>{err}</Banner> : null}
      {rows.length === 0 && !loading ? (
        <GlassCard>
          <Text style={{ color: colors.textMuted, textAlign: 'center', paddingVertical: 24 }}>No uploads yet</Text>
        </GlassCard>
      ) : (
        <View style={{ gap: 12 }}>
          {rows.map((row) => (
            <Pressable key={row.id} onPress={() => router.push(`/(admin)/result/${row.id}`)}>
              <GlassCard style={styles.card}>
                <Image source={{ uri: rewriteBackendHost(row.imageUrl ?? '') }} style={[styles.thumb, { borderColor: colors.cardBorder }]} />
                <View style={styles.info}>
                  <Text style={[styles.user, { color: colors.text }]} numberOfLines={1}>
                    {row.userName || row.userEmail || '—'}
                  </Text>
                  <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
                    {row.userEmail} · {formatDate(row.createdAt as Timestamp)}
                  </Text>
                </View>
                <View style={styles.right}>
                  <Text style={[styles.cat, { color: colors.accent }]}>{row.result?.category ?? '—'}</Text>
                  {row.result?.confidence != null ? <Pill>{`${row.result.confidence}%`}</Pill> : null}
                </View>
              </GlassCard>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  thumb: { width: 48, height: 48, borderRadius: 10, borderWidth: 1 },
  info: { flex: 1, minWidth: 0 },
  user: { fontSize: 14, fontWeight: '600' },
  meta: { fontSize: 12, marginTop: 2 },
  right: { alignItems: 'flex-end', gap: 4 },
  cat: { fontSize: 13, fontWeight: '700' },
})
