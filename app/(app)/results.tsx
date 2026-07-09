import { useCallback, useState } from 'react'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { collection, getDocs, query, where, type Timestamp } from 'firebase/firestore'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/components/Screen'
import { GlassCard } from '@/components/GlassCard'
import { PageHeader, Pill, Banner } from '@/components/ui'
import { db } from '@/services/firebase'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/theme/ThemeContext'
import { labelForCategory } from '@/constants/leukemia'
import { rewriteBackendHost } from '@/config'
import type { DetectionResult } from '@/types'

interface Row {
  id: string
  imageUrl: string
  createdAt?: Timestamp
  result?: DetectionResult
  patient?: { fullName?: string; patientId?: string }
}

function formatDate(ts?: Timestamp): string {
  if (!ts?.toDate) return '—'
  return ts.toDate().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export default function Results() {
  const { colors } = useTheme()
  const { user } = useAuth()
  const router = useRouter()
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!user?.uid || !db) {
      setLoading(false)
      return
    }
    setErr(null)
    try {
      const q = query(collection(db, 'uploads'), where('userId', '==', user.uid))
      const snap = await getDocs(q)
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Row)
      list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0))
      setRows(list)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load results')
    } finally {
      setLoading(false)
    }
  }, [user?.uid])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  return (
    <Screen refreshing={loading} onRefresh={load}>
      <PageHeader title="Results" subtitle="Your analysis history and confidence scores" />
      {err ? <Banner>{err}</Banner> : null}

      {rows.length === 0 && !loading ? (
        <GlassCard>
          <View style={styles.empty}>
            <Ionicons name="images-outline" size={44} color={colors.textMuted} />
            <Text style={{ color: colors.textSecondary, marginTop: 12 }}>No uploads yet.</Text>
            <Pressable onPress={() => router.push('/(app)/upload')} style={{ marginTop: 12 }}>
              <Text style={{ color: colors.accent, fontWeight: '600' }}>Upload your first image</Text>
            </Pressable>
          </View>
        </GlassCard>
      ) : (
        <View style={{ gap: 12 }}>
          {rows.map((row) => (
            <Pressable key={row.id} onPress={() => router.push(`/(app)/result/${row.id}`)}>
              <GlassCard style={styles.card}>
                <Image source={{ uri: rewriteBackendHost(row.imageUrl) }} style={[styles.thumb, { borderColor: colors.cardBorder }]} />
                <View style={styles.info}>
                  <Text style={[styles.cls, { color: colors.text }]} numberOfLines={1}>
                    {row.result ? (row.result.categoryLabel ?? labelForCategory(row.result.category)) : 'Pending'}
                  </Text>
                  <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
                    {row.patient?.fullName ? `${row.patient.fullName} · ` : ''}
                    {formatDate(row.createdAt)}
                  </Text>
                </View>
                <View style={styles.right}>
                  <Pill>{row.result?.confidence != null ? `${row.result.confidence}%` : '—'}</Pill>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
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
  empty: { alignItems: 'center', paddingVertical: 40 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  thumb: { width: 60, height: 60, borderRadius: 10, borderWidth: 1 },
  info: { flex: 1, minWidth: 0 },
  cls: { fontSize: 15, fontWeight: '600' },
  meta: { fontSize: 12, marginTop: 3 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 6 },
})
