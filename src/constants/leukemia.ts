import type { LeukemiaClassCode } from '@/types'

export const LEUKEMIA_CLASS_LABELS: Record<LeukemiaClassCode, string> = {
  ALL: 'Acute Lymphoblastic Leukemia',
  AML: 'Acute Myeloid Leukemia',
  CLL: 'Chronic Lymphocytic Leukemia',
  CML: 'Chronic Myeloid Leukemia',
  Healthy: 'Healthy',
}

export const LEUKEMIA_CLASS_CODES: LeukemiaClassCode[] = ['ALL', 'AML', 'CLL', 'CML', 'Healthy']

const CODES = new Set<string>(Object.keys(LEUKEMIA_CLASS_LABELS))

export function isLeukemiaClassCode(s: string): s is LeukemiaClassCode {
  return CODES.has(s)
}

/** Map API / legacy labels to a leukemia class code. */
export function normalizeLeukemiaCategory(raw: string | undefined): LeukemiaClassCode {
  if (!raw?.trim()) return 'Healthy'
  const t = raw.trim()
  const u = t.toUpperCase()
  if (u === 'ALL' || u.startsWith('ALL')) return 'ALL'
  if (u === 'AML' || u.startsWith('AML')) return 'AML'
  if (u === 'CLL' || u.startsWith('CLL')) return 'CLL'
  if (u === 'CML' || u.startsWith('CML')) return 'CML'
  if (u === 'HEALTHY' || u === 'H' || u.startsWith('H ') || u.startsWith('H TRAIN')) return 'Healthy'
  if (isLeukemiaClassCode(t)) return t
  if (isLeukemiaClassCode(u)) return u as LeukemiaClassCode
  return 'Healthy'
}

/** Resolve display label from model output (code or unknown string). */
export function labelForCategory(category: string): string {
  const t = category.trim()
  const upper = t.toUpperCase()
  if (isLeukemiaClassCode(upper)) return LEUKEMIA_CLASS_LABELS[upper]
  if (isLeukemiaClassCode(t)) return LEUKEMIA_CLASS_LABELS[t]
  return category
}
