import { useCallback, useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import {
  collection,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  type Timestamp,
} from 'firebase/firestore'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/components/Screen'
import { GlassCard } from '@/components/GlassCard'
import { PageHeader, SectionLabel, Banner } from '@/components/ui'
import { Logo } from '@/components/Logo'
import { db } from '@/services/firebase'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/theme/ThemeContext'
import { CLASS_COLORS } from '@/theme/colors'
import { labelForCategory, LEUKEMIA_CLASS_CODES, normalizeLeukemiaCategory } from '@/constants/leukemia'
import type { LeukemiaClassCode, UploadFirestoreRow } from '@/types'

function lastNDates(n: number): Date[] {
  const out: Date[] = []
  const now = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    d.setHours(0, 0, 0, 0)
    out.push(d)
  }
  return out
}
const dayKey = (d: Date) => d.toISOString().slice(0, 10)

export default function AdminAnalytics() {
  const { colors } = useTheme()
  const { user, profile } = useAuth()
  const [uploads, setUploads] = useState<UploadFirestoreRow[]>([])
  const [userCount, setUserCount] = useState<number | null>(null)
  const [uploadCount, setUploadCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!db) {
      setLoading(false)
      return
    }
    setErr(null)
    try {
      const q = query(collection(db, 'uploads'), orderBy('createdAt', 'desc'), limit(300))
      const snap = await getDocs(q)
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as UploadFirestoreRow)
      setUploads(rows)

      // Exact totals via aggregate counts (don't read every doc).
      try {
        const [usersAgg, uploadsAgg] = await Promise.all([
          getCountFromServer(collection(db, 'users')),
          getCountFromServer(collection(db, 'uploads')),
        ])
        setUserCount(usersAgg.data().count)
        setUploadCount(uploadsAgg.data().count)
      } catch {
        setUserCount(null)
        setUploadCount(rows.length)
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load analytics')
    } finally {
      setLoading(false)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  const trend = useMemo(() => {
    const days = lastNDates(7)
    const counts: Record<string, number> = {}
    days.forEach((d) => (counts[dayKey(d)] = 0))
    uploads.forEach((u) => {
      const ts = u.createdAt as Timestamp | undefined
      if (!ts?.toDate) return
      const k = dayKey(ts.toDate())
      if (counts[k] !== undefined) counts[k] += 1
    })
    return days.map((d) => ({
      label: d.toLocaleDateString(undefined, { weekday: 'short' }),
      value: counts[dayKey(d)] ?? 0,
    }))
  }, [uploads])

  const distribution = useMemo(() => {
    const counts: Record<LeukemiaClassCode, number> = { ALL: 0, AML: 0, CLL: 0, CML: 0, Healthy: 0 }
    uploads.forEach((u) => {
      counts[normalizeLeukemiaCategory(u.result?.category)] += 1
    })
    const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1
    return LEUKEMIA_CLASS_CODES.filter((c) => counts[c] > 0).map((code) => ({
      code,
      name: labelForCategory(code),
      value: counts[code],
      pct: Math.round((counts[code] / total) * 100),
    }))
  }, [uploads])

  const kpis = useMemo(() => {
    const scored = uploads.filter((u) => typeof u.result?.confidence === 'number')
    const analyzed = uploads.filter((u) => u.result?.category).length
    const leukemiaCases = uploads.filter(
      (u) => u.result?.category && normalizeLeukemiaCategory(u.result?.category) !== 'Healthy',
    ).length
    const avgConfidence = scored.length
      ? Math.round(scored.reduce((s, u) => s + (u.result?.confidence ?? 0), 0) / scored.length)
      : 0
    const detectionRate = analyzed ? Math.round((leukemiaCases / analyzed) * 100) : 0
    return { leukemiaCases, avgConfidence, detectionRate }
  }, [uploads])

  const statCards: {
    label: string
    value: string | number
    icon: keyof typeof Ionicons.glyphMap
    sub: string
  }[] = [
    { label: 'Total Users', value: userCount ?? '—', icon: 'people-outline', sub: 'Registered accounts' },
    {
      label: 'Total Uploads',
      value: uploadCount ?? uploads.length,
      icon: 'images-outline',
      sub: 'Smear images',
    },
    {
      label: 'Leukemia Cases',
      value: kpis.leukemiaCases,
      icon: 'warning-outline',
      sub: `${kpis.detectionRate}% of analyzed`,
    },
    { label: 'Avg Confidence', value: `${kpis.avgConfidence}%`, icon: 'speedometer-outline', sub: 'Recent predictions' },
  ]

  const maxTrend = Math.max(1, ...trend.map((t) => t.value))

  return (
    <Screen refreshing={loading} onRefresh={load}>
      <View style={styles.brandRow}>
        <Logo size="nav" />
        <View>
          <Text style={[styles.brandName, { color: colors.text }]}>Leukemia Detection</Text>
          <Text style={[styles.brandSub, { color: colors.textMuted }]}>Admin console</Text>
        </View>
      </View>
      <PageHeader
        title={`Hi, ${(profile?.name || user?.displayName || 'Admin').split(' ')[0]}`}
        subtitle="Platform-wide upload trends and detection mix"
      />
      {err ? <Banner>{err}</Banner> : null}

      <View style={styles.grid}>
        {statCards.map((c) => (
          <GlassCard key={c.label} style={styles.statCard}>
            <View style={styles.statHead}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>{c.label}</Text>
              <View style={[styles.iconBox, { backgroundColor: colors.pageSecondary, borderColor: colors.cardBorder }]}>
                <Ionicons name={c.icon} size={16} color={colors.accent} />
              </View>
            </View>
            <Text style={[styles.statValue, { color: colors.accent }]}>{c.value}</Text>
            <Text style={[styles.statSub, { color: colors.textMuted }]}>{c.sub}</Text>
          </GlassCard>
        ))}
      </View>

      <GlassCard>
        <SectionLabel>Upload trends · last 7 days</SectionLabel>
        <View style={styles.trendRow}>
          {trend.map((t, i) => (
            <View key={i} style={styles.trendCol}>
              <View style={styles.trendBarWrap}>
                <View
                  style={[
                    styles.trendBar,
                    { height: `${(t.value / maxTrend) * 100}%`, backgroundColor: colors.accent },
                  ]}
                />
              </View>
              <Text style={[styles.trendVal, { color: colors.text }]}>{t.value}</Text>
              <Text style={[styles.trendLabel, { color: colors.textMuted }]}>{t.label}</Text>
            </View>
          ))}
        </View>
      </GlassCard>

      <GlassCard style={{ marginTop: 16 }}>
        <SectionLabel>Detection distribution</SectionLabel>
        {distribution.length === 0 ? (
          <Text style={{ color: colors.textMuted, paddingVertical: 24, textAlign: 'center' }}>No data yet</Text>
        ) : (
          <View style={{ gap: 14, marginTop: 6 }}>
            {distribution.map((d) => (
              <View key={d.code} style={{ gap: 6 }}>
                <View style={styles.distHead}>
                  <View style={styles.distLabelWrap}>
                    <View style={[styles.dot, { backgroundColor: CLASS_COLORS[d.code] }]} />
                    <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                      {d.code} · {d.value}
                    </Text>
                  </View>
                  <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>{d.pct}%</Text>
                </View>
                <View style={[styles.distTrack, { backgroundColor: colors.pageSecondary }]}>
                  <View style={[styles.distFill, { width: `${d.pct}%`, backgroundColor: CLASS_COLORS[d.code] }]} />
                </View>
              </View>
            ))}
          </View>
        )}
      </GlassCard>
    </Screen>
  )
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  brandName: { fontSize: 17, fontWeight: '700' },
  brandSub: { fontSize: 12, marginTop: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  statCard: { width: '47.5%', flexGrow: 1 },
  statHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  statLabel: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5, flex: 1 },
  iconBox: { borderWidth: 1, borderRadius: 10, padding: 6 },
  statValue: { fontSize: 26, fontWeight: '800', marginTop: 10, fontVariant: ['tabular-nums'] },
  statSub: { fontSize: 11, marginTop: 2 },
  trendRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 160, marginTop: 8 },
  trendCol: { flex: 1, alignItems: 'center' },
  trendBarWrap: { flex: 1, width: 18, justifyContent: 'flex-end' },
  trendBar: { width: '100%', borderRadius: 6, minHeight: 3 },
  trendVal: { fontSize: 12, fontWeight: '700', marginTop: 6 },
  trendLabel: { fontSize: 11, marginTop: 2 },
  distHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  distLabelWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  distTrack: { height: 10, borderRadius: 999, overflow: 'hidden' },
  distFill: { height: '100%', borderRadius: 999 },
})
