import { useCallback, useState } from 'react'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { Ionicons } from '@expo/vector-icons'
import { Screen } from '@/components/Screen'
import { GlassCard } from '@/components/GlassCard'
import { Button } from '@/components/Button'
import { PageHeader, SectionLabel, Banner } from '@/components/ui'
import { PatientForm } from '@/components/PatientForm'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/theme/ThemeContext'
import { uploadAndAnalyze } from '@/services/uploadService'
import {
  defaultPatientFormState,
  isPatientFormComplete,
  validatePatientForm,
  type PatientFormState,
} from '@/utils/patientForm'
import type { PickedImage } from '@/types'

function toPickedImage(asset: ImagePicker.ImagePickerAsset): PickedImage {
  const uri = asset.uri
  const guessedExt = uri.split('.').pop()?.toLowerCase()
  const mime =
    asset.mimeType ?? (guessedExt === 'png' ? 'image/png' : 'image/jpeg')
  const ext = mime === 'image/png' ? 'png' : 'jpg'
  return { uri, mimeType: mime, fileName: asset.fileName ?? `smear.${ext}` }
}

export default function Upload() {
  const { colors } = useTheme()
  const { user, profile } = useAuth()
  const router = useRouter()
  const [image, setImage] = useState<PickedImage | null>(null)
  const [patient, setPatient] = useState<PatientFormState>(() => defaultPatientFormState())
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canRun = !!image && isPatientFormComplete(patient)

  const patchPatient = useCallback((patch: Partial<PatientFormState>) => {
    setPatient((p) => ({ ...p, ...patch }))
    setFieldErrors((e) => {
      const next = { ...e }
      for (const k of Object.keys(patch)) delete next[k]
      return next
    })
  }, [])

  async function pickFrom(source: 'library' | 'camera') {
    setError(null)
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync()
        if (!perm.granted) {
          setError('Camera permission is required to capture a smear image.')
          return
        }
      }
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ quality: 0.9, mediaTypes: ['images'] })
          : await ImagePicker.launchImageLibraryAsync({ quality: 0.9, mediaTypes: ['images'] })
      if (!result.canceled && result.assets[0]) {
        setImage(toPickedImage(result.assets[0]))
      }
    } catch {
      setError('Could not open the image source. Please try again.')
    }
  }

  async function handleAnalyze() {
    if (!image || !user?.email) return
    const { data, errors } = validatePatientForm(patient)
    if (!data) {
      setFieldErrors(errors)
      setError('Please complete all required patient fields.')
      return
    }
    setFieldErrors({})
    setLoading(true)
    setError(null)
    try {
      const { id } = await uploadAndAnalyze(
        image,
        { uid: user.uid, email: user.email, name: profile?.name || user.displayName || user.email },
        data,
      )
      router.push(`/(app)/result/${id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed. Check your connection and Firestore rules.')
    } finally {
      setLoading(false)
    }
  }

  function reset() {
    setImage(null)
    setPatient(defaultPatientFormState())
    setFieldErrors({})
    setError(null)
  }

  return (
    <Screen>
      <PageHeader
        title="Smear analysis"
        subtitle="Upload a blood-smear image, enter patient details, then run analysis."
      />

      <GlassCard>
        <SectionLabel>1 · Specimen image</SectionLabel>
        {image ? (
          <View style={styles.previewWrap}>
            <Image source={{ uri: image.uri }} style={styles.preview} resizeMode="contain" />
            {loading && (
              <View style={[styles.previewOverlay, { backgroundColor: colors.page + 'cc' }]}>
                <Ionicons name="sync" size={28} color={colors.accent} />
                <Text style={{ color: colors.text, marginTop: 8 }}>Running analysis…</Text>
              </View>
            )}
          </View>
        ) : (
          <View style={[styles.dropzone, { borderColor: colors.cardBorder, backgroundColor: colors.pageSecondary }]}>
            <View style={[styles.dropIcon, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <Ionicons name="image-outline" size={30} color={colors.accent} />
            </View>
            <Text style={[styles.dropTitle, { color: colors.text }]}>No image selected</Text>
            <Text style={[styles.dropSub, { color: colors.textMuted }]}>PNG or JPG · leukemia smear</Text>
          </View>
        )}

        <View style={styles.pickRow}>
          <Button
            variant="secondary"
            onPress={() => pickFrom('library')}
            icon={<Ionicons name="images-outline" size={18} color={colors.text} />}
            style={styles.flex1}
          >
            Gallery
          </Button>
          <Button
            variant="secondary"
            onPress={() => pickFrom('camera')}
            icon={<Ionicons name="camera-outline" size={18} color={colors.text} />}
            style={styles.flex1}
          >
            Camera
          </Button>
        </View>
        {image ? (
          <Pressable onPress={() => setImage(null)} style={styles.clearBtn}>
            <Text style={{ color: colors.textMuted }}>Clear image</Text>
          </Pressable>
        ) : null}
      </GlassCard>

      <View style={styles.formSection}>
        <SectionLabel>2 · Patient information</SectionLabel>
        <GlassCard>
          <PatientForm value={patient} errors={fieldErrors} onChange={patchPatient} />
        </GlassCard>
      </View>

      {error ? <Banner>{error}</Banner> : null}

      <View style={styles.actions}>
        <Button variant="ghost" disabled={loading} onPress={reset} style={styles.flex1}>
          Reset all
        </Button>
        <Button disabled={!canRun} loading={loading} onPress={handleAnalyze} style={styles.flex2}>
          {loading ? 'Analyzing…' : 'Run analysis'}
        </Button>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  previewWrap: { borderRadius: 14, overflow: 'hidden', marginBottom: 12 },
  preview: { width: '100%', height: 240, borderRadius: 14 },
  previewOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  dropzone: {
    minHeight: 180,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    marginBottom: 12,
  },
  dropIcon: { borderWidth: 1, borderRadius: 999, padding: 16, marginBottom: 12 },
  dropTitle: { fontSize: 15, fontWeight: '600' },
  dropSub: { fontSize: 12, marginTop: 4 },
  pickRow: { flexDirection: 'row', gap: 12 },
  flex1: { flex: 1 },
  flex2: { flex: 2 },
  clearBtn: { alignSelf: 'flex-end', paddingVertical: 10, paddingHorizontal: 4, marginTop: 4 },
  formSection: { marginTop: 20 },
  actions: { flexDirection: 'row', gap: 12, marginTop: 20 },
})
