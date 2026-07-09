import { useCallback, useState } from 'react'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { doc, getDoc } from 'firebase/firestore'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { Screen } from '@/components/Screen'
import { GlassCard } from '@/components/GlassCard'
import { Button } from '@/components/Button'
import { SectionLabel, FullScreenLoader } from '@/components/ui'
import { ProbabilityBars } from '@/components/BarChart'
import { db } from '@/services/firebase'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/theme/ThemeContext'
import { labelForCategory } from '@/constants/leukemia'
import { generateReportPdf } from '@/utils/generateReportPdf'
import { rewriteBackendHost } from '@/config'
import type { DetectionResult, PatientInfo } from '@/types'

interface Detail {
  id: string
  userId: string
  imageUrl: string
  patient?: PatientInfo | null
  result?: DetectionResult
}

function InfoRow({ label, value }: { label: string; value?: string | number }) {
  const { colors } = useTheme()
  if (value === undefined || value === null || String(value).trim() === '') return null
  return (
    <View style={styles.infoRow}>
      <Text style={[styles.infoKey, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[styles.infoVal, { color: colors.text }]}>{value}</Text>
    </View>
  )
}

/**
 * Full analysis detail view, shared by the user route (`(app)/result/[id]`) and
 * the admin route (`(admin)/result/[id]`) so back-navigation stays inside the
 * group the user came from.
 */
export function ResultDetailView({ id, backLabel = 'Back' }: { id: string; backLabel?: string }) {
  const { colors } = useTheme()
  const { user, profile } = useAuth()
  const router = useRouter()
  const [data, setData] = useState<Detail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pdfLoading, setPdfLoading] = useState(false)

  const load = useCallback(async () => {
    if (!id || !db || !user) {
      setLoading(false)
      return
    }
    try {
      const snap = await getDoc(doc(db, 'uploads', id))
      if (!snap.exists()) {
        setError('Result not found')
        return
      }
      const raw = snap.data() as Record<string, unknown>
      const row: Detail = {
        id: snap.id,
        userId: String(raw.userId ?? ''),
        imageUrl: String(raw.imageUrl ?? ''),
        patient: (raw.patient as PatientInfo) ?? null,
        result: raw.result as DetectionResult,
      }
      const isAdmin = profile?.role === 'admin'
      if (row.userId !== user.uid && !isAdmin) {
        setError('You do not have access to this result')
        return
      }
      if (!row.result) {
        setError('Invalid or incomplete analysis data')
        return
      }
      setData(row)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }, [id, user, profile?.role])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  async function handlePdf() {
    if (!data?.result) return
    setPdfLoading(true)
    try {
      await generateReportPdf({
        reportId: data.id,
        patient: data.patient ?? null,
        imageUrl: data.imageUrl,
        category: data.result.category,
        categoryLabel: data.result.categoryLabel ?? labelForCategory(data.result.category),
        confidence: data.result.confidence,
        heatmapUrl: data.result.heatmapUrl ?? null,
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'PDF export failed')
    } finally {
      setPdfLoading(false)
    }
  }

  if (loading) return <FullScreenLoader label="Loading result…" />

  if (error || !data || !data.result) {
    return (
      <Screen>
        <GlassCard>
          <Text style={{ color: colors.dangerText }}>{error || 'Not found'}</Text>
          <Pressable onPress={() => router.back()} style={{ marginTop: 12 }}>
            <Text style={{ color: colors.accent }}>{backLabel}</Text>
          </Pressable>
        </GlassCard>
      </Screen>
    )
  }

  const result = data.result
  const displayLabel = result.categoryLabel ?? labelForCategory(result.category)
  const p = data.patient

  return (
    <Screen>
      <Pressable onPress={() => router.back()} style={styles.back}>
        <Ionicons name="arrow-back" size={18} color={colors.textSecondary} />
        <Text style={{ color: colors.textSecondary }}>{backLabel}</Text>
      </Pressable>

      {/* Prediction band */}
      <GlassCard style={[styles.band, { borderColor: colors.accent + '55' }]}>
        <View style={styles.bandLeft}>
          <SectionLabel>Predicted class</SectionLabel>
          <Text style={[styles.bandCls, { color: colors.text }]}>{displayLabel}</Text>
          <Text style={[styles.bandCode, { color: colors.navActiveText }]}>{result.category}</Text>
        </View>
        <View style={styles.bandRight}>
          <SectionLabel>Confidence</SectionLabel>
          <Text style={[styles.bandConf, { color: colors.accent }]}>{result.confidence}%</Text>
        </View>
      </GlassCard>

      {result.stage ? (
        <GlassCard style={{ marginTop: 12 }}>
          <SectionLabel>Stage / severity</SectionLabel>
          <Text style={{ color: colors.text, fontSize: 16 }}>{result.stage}</Text>
        </GlassCard>
      ) : null}

      {/* Images */}
      <GlassCard style={{ marginTop: 12 }}>
        <SectionLabel>Original smear</SectionLabel>
        <Image source={{ uri: rewriteBackendHost(data.imageUrl) }} style={styles.image} resizeMode="contain" />
      </GlassCard>

      <GlassCard style={{ marginTop: 12 }}>
        <SectionLabel>Grad-CAM heatmap (model saliency)</SectionLabel>
        {result.heatmapUrl ? (
          <>
            <Image source={{ uri: rewriteBackendHost(result.heatmapUrl) }} style={styles.image} resizeMode="contain" />
            <View style={[styles.legend, { borderColor: colors.cardBorder, backgroundColor: colors.tableHeadBg }]}>
              <Text style={[styles.legendLabel, { color: colors.textMuted }]}>LEGEND</Text>
              <LinearGradient
                colors={['#1e3a5f', '#c1121f', '#f59e0b']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.legendBar}
              />
              <Text style={{ color: colors.textSecondary, fontSize: 11 }}>Low → high</Text>
            </View>
          </>
        ) : (
          <View style={[styles.noHeat, { borderColor: colors.cardBorder, backgroundColor: colors.tableHeadBg }]}>
            <Ionicons name="scan-outline" size={36} color={colors.textMuted} />
            <Text style={{ color: colors.textSecondary, marginTop: 8, fontSize: 13 }}>
              Heatmap not available (backend not connected).
            </Text>
          </View>
        )}
      </GlassCard>

      {/* Patient info */}
      {p ? (
        <GlassCard style={{ marginTop: 12 }}>
          <SectionLabel>Patient information</SectionLabel>
          <InfoRow label="Name" value={p.fullName} />
          <InfoRow label="Patient ID" value={p.patientId} />
          <InfoRow label="Age" value={`${p.age} years`} />
          <InfoRow label="Gender" value={p.gender} />
          <InfoRow label="Blood group" value={p.bloodGroup} />
          <InfoRow label="Contact" value={p.contactNumber} />
          <InfoRow label="Hospital / lab" value={p.hospitalName} />
          <InfoRow label="Test date" value={p.testDate} />
          <InfoRow label="Doctor" value={p.doctorName} />
          <InfoRow label="Notes" value={p.symptomsNotes} />
        </GlassCard>
      ) : null}

      {/* Probabilities */}
      <GlassCard style={{ marginTop: 12 }}>
        <SectionLabel>Class probabilities</SectionLabel>
        <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 4 }}>
          Scores across ALL, AML, CLL, CML, Healthy
        </Text>
        <ProbabilityBars data={result.predictions ?? []} />
      </GlassCard>

      <Button
        onPress={handlePdf}
        loading={pdfLoading}
        icon={<Ionicons name="download-outline" size={18} color={colors.btnPrimaryText} />}
        style={{ marginTop: 16 }}
        fullWidth
      >
        {pdfLoading ? 'Preparing PDF…' : 'Download PDF report'}
      </Button>
    </Screen>
  )
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  band: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', borderWidth: 1 },
  bandLeft: { flex: 1 },
  bandRight: { alignItems: 'flex-end' },
  bandCls: { fontSize: 20, fontWeight: '800', marginTop: 2 },
  bandCode: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  bandConf: { fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'] },
  image: { width: '100%', height: 260, borderRadius: 12, marginTop: 8 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 10, padding: 10, marginTop: 10 },
  legendLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  legendBar: { flex: 1, height: 8, borderRadius: 999 },
  noHeat: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderStyle: 'dashed', borderRadius: 12, paddingVertical: 40, marginTop: 8 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, gap: 16 },
  infoKey: { fontSize: 13 },
  infoVal: { fontSize: 13, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
})
