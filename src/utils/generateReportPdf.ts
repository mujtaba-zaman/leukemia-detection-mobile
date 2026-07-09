import * as Print from 'expo-print'
import * as Sharing from 'expo-sharing'
import { File } from 'expo-file-system'
import { Asset } from 'expo-asset'
import { rewriteBackendHost } from '@/config'
import type { PatientInfo } from '@/types'

interface ReportInput {
  reportId: string
  patient: PatientInfo | null
  imageUrl: string
  category: string
  categoryLabel: string
  confidence: number
  heatmapUrl: string | null
}

const REPORT_BG = require('../../assets/brand/report-bg.png')

/** Theme colors used in the report (mirrors web --ld-* dark tokens). */
const C = {
  accent: '#00c2ff',
  brandRed: '#c1121f',
  card: 'rgba(43,43,43,0.82)',
  cardBorder: '#4a4a4a',
  text: '#d1d5db',
  muted: '#9ca3af',
  white: '#ffffff',
}

function esc(v: unknown): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/** Fetch a remote/local image and return a base64 data URI (embeds reliably in the PDF). */
async function toDataUri(url: string | null): Promise<string | null> {
  if (!url) return null
  const fixed = rewriteBackendHost(url)
  if (fixed.startsWith('data:')) return fixed
  try {
    const res = await fetch(fixed)
    if (!res.ok) return null
    const blob = await res.blob()
    const dataUrl: string = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(String(reader.result))
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
    return dataUrl
  } catch {
    return null
  }
}

/** Load the bundled report background as a base64 data URI for the PDF body. */
async function backgroundDataUri(): Promise<string | null> {
  try {
    const asset = Asset.fromModule(REPORT_BG)
    await asset.downloadAsync()
    const uri = asset.localUri ?? asset.uri
    if (!uri) return null
    const file = new File(uri)
    const base64 = await file.base64()
    return `data:image/png;base64,${base64}`
  } catch {
    return null
  }
}

function buildLdsReportId(uploadId: string): string {
  const year = new Date().getFullYear()
  if (uploadId && uploadId.length >= 4) return `LDS-${year}-${uploadId.slice(-6).toUpperCase()}`
  return `LDS-${year}-${String(Date.now()).slice(-6)}`
}

function row(label: string, value: unknown): string {
  if (value === undefined || value === null || String(value).trim() === '') return ''
  return `<div class="lv"><span class="k">${esc(label)}</span><span class="v">${esc(value)}</span></div>`
}

function imageCell(title: string, dataUri: string | null, emptyText: string): string {
  const inner = dataUri
    ? `<img src="${dataUri}" />`
    : `<div class="empty">${esc(emptyText)}</div>`
  return `<figure><figcaption>${esc(title)}</figcaption><div class="frame">${inner}</div></figure>`
}

function buildHtml(
  r: ReportInput,
  ldsId: string,
  bg: string | null,
  originalUri: string | null,
  heatmapUri: string | null,
): string {
  const now = new Date()
  const date = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  const time = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
  const p = r.patient

  const bgLayer = bg
    ? `<div class="bg" style="background-image:url('${bg}')"></div><div class="bg-tint"></div>`
    : ''

  const patientRows = p
    ? [
        row('Patient Name', p.fullName),
        row('Patient ID', p.patientId),
        row('Age', `${p.age} years`),
        row('Gender', p.gender),
        row('Blood Group', p.bloodGroup),
        row('Contact', p.contactNumber),
        row('Hospital / Laboratory', p.hospitalName),
        row('Test Date', p.testDate),
        row('Doctor Name', p.doctorName),
      ].join('')
    : ''

  const notes = p?.symptomsNotes
    ? `<div class="notes"><span class="k">Symptoms / Notes</span><p>${esc(p.symptomsNotes)}</p></div>`
    : ''

  return `<!DOCTYPE html><html><head><meta charset="utf-8" />
  <style>
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { margin: 0; padding: 0; background: #181818; }
    /* One fixed A4 page — clips any overflow so the report never spills to page 2
       and the background stays perfectly aligned to the page box. */
    .page {
      position: relative;
      width: 210mm;
      /* Slightly under A4 height so sub-pixel rounding can never push a blank
         second page; overflow is clipped to keep everything on one sheet. */
      height: 292mm;
      overflow: hidden;
      font-family: Helvetica, Arial, sans-serif;
      color: ${C.text};
      background: #181818;
    }
    .bg {
      position: absolute; inset: 0;
      background-size: cover; background-position: center;
      filter: blur(6px); opacity: 0.4; z-index: 0;
    }
    .bg-tint { position: absolute; inset: 0; background: rgba(24,24,24,0.62); z-index: 0; }
    .frame-border {
      position: absolute; inset: 8mm; border: 1px solid rgba(255,255,255,0.85); z-index: 1; pointer-events: none;
    }
    .frame-border::after {
      content: ''; position: absolute; inset: 3px; border: 0.5px solid rgba(255,255,255,0.55);
    }
    .content { position: relative; z-index: 2; padding: 14mm 13mm; }

    header { text-align: center; margin-bottom: 4px; }
    header h1 { font-size: 19px; font-weight: 800; color: ${C.white}; margin: 0; letter-spacing: 0.5px; }
    header .sub { font-size: 10px; color: ${C.white}; margin-top: 3px; }
    header .rule { width: 190px; height: 2px; background: ${C.brandRed}; margin: 7px auto 0; }
    .meta { text-align: right; font-size: 8px; color: ${C.muted}; margin-top: -40px; margin-bottom: 26px; }
    .meta .id { color: ${C.white}; font-weight: 700; }

    .card {
      background: ${C.card}; border: 1px solid ${C.cardBorder}; border-radius: 8px;
      padding: 11px 14px; margin-bottom: 11px;
    }
    .card.accent { border-left: 3px solid ${C.accent}; }
    .title { font-size: 12px; font-weight: 800; color: ${C.white}; margin: 0 0 3px; }
    .title-rule { width: 44px; height: 2px; background: ${C.brandRed}; margin-bottom: 10px; }

    .grid { display: flex; flex-wrap: wrap; }
    .lv { width: 50%; margin-bottom: 9px; }
    .lv .k, .notes .k { display: block; font-size: 8px; font-weight: 700; color: ${C.white}; text-transform: uppercase; letter-spacing: 0.4px; }
    .lv .v { display: block; font-size: 10px; color: ${C.text}; margin-top: 2px; }
    .notes { margin-top: 2px; }
    .notes p { font-size: 10px; color: ${C.text}; margin: 3px 0 0; white-space: pre-wrap; }

    .diag { display: flex; justify-content: space-between; align-items: flex-end; }
    .diag .dl { font-size: 9px; color: ${C.muted}; }
    .diag .dv { font-size: 13px; font-weight: 800; color: ${C.white}; margin-top: 3px; }
    .diag .conf { font-size: 30px; font-weight: 800; color: ${C.brandRed}; line-height: 1; }

    .interp { font-size: 9px; color: ${C.text}; margin: 0; }

    .imgs { display: flex; gap: 14px; margin-top: 4px; }
    figure { flex: 1; margin: 0; text-align: center; }
    figcaption { font-size: 8px; font-weight: 700; color: ${C.white}; margin-bottom: 6px; }
    .frame {
      border: 1px solid rgba(255,255,255,0.8); background: #222; border-radius: 4px;
      height: 135px; display: flex; align-items: center; justify-content: center; overflow: hidden;
    }
    .frame img { width: 100%; height: 100%; object-fit: contain; }
    .frame .empty { font-size: 9px; color: ${C.muted}; }
    .legend { display: flex; align-items: center; gap: 6px; margin-top: 8px; justify-content: center; }
    .legend .bar { width: 120px; height: 7px; border-radius: 999px;
      background: linear-gradient(90deg, #1e3a5f, ${C.brandRed}, #f59e0b); }
    .legend span { font-size: 8px; color: ${C.text}; }

    /* Pinned to the page bottom so it always aligns inside the single A4 box. */
    footer {
      position: absolute; left: 13mm; right: 13mm; bottom: 11mm;
      text-align: center; border-top: 1px solid ${C.cardBorder}; padding-top: 8px; z-index: 2;
    }
    footer .f1 { font-size: 8px; color: ${C.white}; }
    footer .f2 { font-size: 7px; color: ${C.muted}; margin-top: 3px; }
  </style></head>
  <body>
    <div class="page">
    ${bgLayer}
    <div class="frame-border"></div>
    <div class="content">
      <header>
        <h1>BLOOD SMEAR ANALYSIS REPORT</h1>
        <div class="sub">AI-Based Leukemia Detection System</div>
        <div class="rule"></div>
      </header>
      <div class="meta">
        Report Date: ${esc(date)}<br />
        Generated Time: ${esc(time)}<br />
        <span class="id">Report ID: ${esc(ldsId)}</span>
      </div>

      ${
        p
          ? `<div class="card">
              <div class="title">Patient Information</div><div class="title-rule"></div>
              <div class="grid">${patientRows}</div>
              ${notes}
            </div>`
          : ''
      }

      <div class="card accent">
        <div class="title">Diagnosis Result</div><div class="title-rule"></div>
        <div class="diag">
          <div>
            <div class="dl">Detected Leukemia Type</div>
            <div class="dv">${esc(r.category)} (${esc(r.categoryLabel)})</div>
          </div>
          <div style="text-align:right">
            <div class="dl">Confidence Score</div>
            <div class="conf">${esc(r.confidence)}%</div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="title">AI Visual Interpretation (Grad-CAM)</div><div class="title-rule"></div>
        <p class="interp">Highlighted regions indicate the areas that most influenced the AI prediction.</p>
        <div class="imgs">
          ${imageCell('Original Blood Smear Image', originalUri, 'Image unavailable')}
          ${imageCell('Heatmap (Grad-CAM)', heatmapUri, 'Heatmap not available')}
        </div>
        ${
          heatmapUri
            ? `<div class="legend"><span>Low</span><div class="bar"></div><span>High saliency</span></div>`
            : ''
        }
      </div>
    </div>

    <footer>
      <div class="f1">Generated by LDS — AI-Based Leukemia Detection System</div>
      <div class="f2">Powered by Deep Learning &amp; Grad-CAM Analysis</div>
    </footer>
    </div>
  </body></html>`
}

/** Render the report to a PDF file and open the share sheet. */
export async function generateReportPdf(input: ReportInput): Promise<void> {
  const ldsId = buildLdsReportId(input.reportId)
  // Fetch images + background in parallel and embed as base64 (remote <img> won't render in print).
  const [bg, originalUri, heatmapUri] = await Promise.all([
    backgroundDataUri(),
    toDataUri(input.imageUrl),
    toDataUri(input.heatmapUrl),
  ])

  const html = buildHtml(input, ldsId, bg, originalUri, heatmapUri)
  const { uri } = await Print.printToFileAsync({ html })

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `Leukemia detection report — ${ldsId}`,
      UTI: 'com.adobe.pdf',
    })
  }
}
