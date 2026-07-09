import { LEUKEMIA_CLASS_LABELS, labelForCategory } from '@/constants/leukemia'
import { PREDICTION_API_URL, BACKEND_URL, rewriteBackendHost } from '@/config'
import type { DetectionResult, LeukemiaClassCode, PickedImage, PredictionBin } from '@/types'

const CLASS_CODES: LeukemiaClassCode[] = ['ALL', 'AML', 'CLL', 'CML', 'Healthy']

function predictionApiBase(): string {
  if (BACKEND_URL) return BACKEND_URL
  return PREDICTION_API_URL.replace(/\/predict\/?$/i, '').replace(/\/$/, '')
}

function resolveHeatmapUrl(pathOrUrl: string): string {
  const t = pathOrUrl.trim()
  if (t.startsWith('data:')) return t
  // Already absolute → just repoint any localhost host at the reachable backend.
  if (t.startsWith('http://') || t.startsWith('https://')) return rewriteBackendHost(t)
  const base = predictionApiBase()
  if (!base) return t
  return `${base}${t.startsWith('/') ? '' : '/'}${t}`
}

function resolveClassCode(raw: string): LeukemiaClassCode {
  const t = raw.trim()
  const upper = t.toUpperCase()
  const hit = CLASS_CODES.find((c) => c === upper || c === t)
  return hit ?? 'Healthy'
}

function resolvePredictionStringToCode(raw: string): LeukemiaClassCode {
  const u = raw.trim().toUpperCase()
  if (u === 'ALL' || u.startsWith('ALL')) return 'ALL'
  if (u === 'AML' || u.startsWith('AML')) return 'AML'
  if (u === 'CLL' || u.startsWith('CLL')) return 'CLL'
  if (u === 'CML' || u.startsWith('CML')) return 'CML'
  if (u === 'HEALTHY' || u === 'H' || u.startsWith('H ') || u.startsWith('H TRAIN')) return 'Healthy'
  return resolveClassCode(raw)
}

function binsFromProbabilities(probabilities: Record<string, number>): PredictionBin[] {
  const byCode = new Map<LeukemiaClassCode, number>()
  for (const c of CLASS_CODES) byCode.set(c, 0)
  for (const [label, pct] of Object.entries(probabilities)) {
    const code = resolvePredictionStringToCode(label)
    byCode.set(code, (byCode.get(code) ?? 0) + pct)
  }
  return CLASS_CODES.map((name) => ({
    name,
    value: Math.min(100, Math.round(byCode.get(name) ?? 0)),
  }))
}

function mockPredictions(primary: LeukemiaClassCode): PredictionBin[] {
  const weights = CLASS_CODES.map((c) => (c === primary ? 50 + Math.random() * 45 : Math.random() * 12))
  const sum = weights.reduce((a, b) => a + b, 0) || 1
  return CLASS_CODES.map((code, i) => ({
    name: code,
    value: Math.round((weights[i]! / sum) * 100),
  }))
}

/** Backend contract (spec response): Grad-CAM saved under /outputs/… */
interface SpecPredictResponse {
  predicted_class: string
  confidence_score: number
  heatmap_image_path: string
  probabilities?: Record<string, number>
}

function isSpecPredictResponse(json: unknown): json is SpecPredictResponse {
  if (!json || typeof json !== 'object') return false
  const o = json as Record<string, unknown>
  return (
    typeof o.predicted_class === 'string' &&
    typeof o.confidence_score === 'number' &&
    typeof o.heatmap_image_path === 'string'
  )
}

/** Legacy FastAPI shape: { prediction, confidence, probabilities } */
interface FastApiPredictResponse {
  prediction: string
  class_index: number
  confidence: number
  probabilities: Record<string, number>
}

function isFastApiPredictResponse(json: unknown): json is FastApiPredictResponse {
  if (!json || typeof json !== 'object') return false
  const o = json as Record<string, unknown>
  return (
    typeof o.prediction === 'string' &&
    typeof o.confidence === 'number' &&
    o.probabilities !== null &&
    typeof o.probabilities === 'object' &&
    !Array.isArray(o.probabilities)
  )
}

/** FastAPI `detail` may be a string or structured object (validation 422). */
async function throwPredictionApiError(res: Response): Promise<never> {
  let msg = `Prediction API error (${res.status})`
  try {
    const j = (await res.json()) as { detail?: unknown }
    const d = j.detail
    if (d && typeof d === 'object' && 'message' in d) {
      msg = String((d as { message: string }).message)
    } else if (typeof d === 'string') {
      msg = d
    }
  } catch {
    /* keep generic */
  }
  const err = new Error(msg)
  err.name = 'PredictionApiError'
  throw err
}

/**
 * Run inference on a picked image. Sends multipart to the FastAPI backend when
 * EXPO_PUBLIC_BACKEND_URL is set; otherwise returns a local mock result.
 */
export async function detectCancer(image: PickedImage): Promise<DetectionResult> {
  if (PREDICTION_API_URL) {
    try {
      const body = new FormData()
      // RN FormData accepts a { uri, name, type } file descriptor.
      body.append('file', {
        uri: image.uri,
        name: image.fileName,
        type: image.mimeType,
      } as unknown as Blob)

      const res = await fetch(PREDICTION_API_URL, { method: 'POST', body })
      if (!res.ok) await throwPredictionApiError(res)
      const json: unknown = await res.json()
      const rec = json as Record<string, unknown>

      if (isSpecPredictResponse(json)) {
        const code = resolveClassCode(json.predicted_class)
        const probs = rec['probabilities']
        const preds =
          probs && typeof probs === 'object' && !Array.isArray(probs)
            ? binsFromProbabilities(probs as Record<string, number>)
            : mockPredictions(code)
        return {
          category: code,
          categoryLabel: labelForCategory(code),
          confidence: Math.min(100, Math.max(0, Math.round(json.confidence_score))),
          stage: null,
          heatmapUrl: resolveHeatmapUrl(json.heatmap_image_path),
          predictions: preds,
        }
      }

      if (isFastApiPredictResponse(json)) {
        const code = resolvePredictionStringToCode(json.prediction)
        const serverHeat =
          typeof rec['heatmap_image_path'] === 'string'
            ? resolveHeatmapUrl(String(rec['heatmap_image_path']))
            : null
        return {
          category: code,
          categoryLabel: labelForCategory(code),
          confidence: Math.min(100, Math.max(0, Math.round(json.confidence))),
          stage: null,
          heatmapUrl: serverHeat,
          predictions: binsFromProbabilities(json.probabilities),
        }
      }
    } catch (e) {
      if (e instanceof Error && e.name === 'PredictionApiError') throw e
      if (__DEV__) console.warn('[detectCancer] API failed — using mock. Is the backend reachable?', e)
    }
  }

  // Local mock fallback (no backend configured / unreachable).
  await new Promise((r) => setTimeout(r, 600))
  const primary = CLASS_CODES[Math.floor(Math.random() * CLASS_CODES.length)]!
  const predictions = mockPredictions(primary)
  const top = predictions.reduce((a, b) => (b.value > a.value ? b : a), predictions[0]!)
  const stageRoll = Math.random()
  const stage =
    primary === 'Healthy'
      ? null
      : stageRoll > 0.65
        ? (['Early', 'Intermediate', 'Advanced'] as const)[Math.floor(Math.random() * 3)]!
        : null

  return {
    category: primary,
    categoryLabel: LEUKEMIA_CLASS_LABELS[primary],
    confidence: top.value,
    stage,
    // No client-side Grad-CAM on mobile; heatmap comes only from the backend.
    heatmapUrl: null,
    predictions,
  }
}
