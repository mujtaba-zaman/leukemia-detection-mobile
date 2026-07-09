import { IMAGE_UPLOAD_API_URL, DEMO_IMAGE_URL, rewriteBackendHost } from '@/config'
import type { PickedImage } from '@/types'

interface UploadJson {
  url?: string
  imageUrl?: string
  data?: { url?: string }
}

/**
 * Upload the picked image to the backend `/upload` endpoint and return a public
 * URL. If no upload endpoint is configured, falls back to a demo placeholder so
 * the app still works offline.
 */
export async function uploadImageFile(image: PickedImage): Promise<string> {
  if (!IMAGE_UPLOAD_API_URL) {
    await new Promise((r) => setTimeout(r, 400))
    return DEMO_IMAGE_URL
  }

  const body = new FormData()
  body.append('file', {
    uri: image.uri,
    name: image.fileName,
    type: image.mimeType,
  } as unknown as Blob)

  let res: Response
  try {
    res = await fetch(IMAGE_UPLOAD_API_URL, { method: 'POST', body })
  } catch {
    throw new Error('Cannot reach image upload API. Check EXPO_PUBLIC_BACKEND_URL and that the phone can reach it.')
  }

  if (!res.ok) throw new Error(`Image upload failed (${res.status})`)

  const json = (await res.json().catch(() => ({}))) as UploadJson
  const url = json.url ?? json.imageUrl ?? json.data?.url
  if (typeof url !== 'string' || !url) {
    throw new Error('Invalid upload response: expected { url } or { imageUrl }')
  }
  // Server returns a localhost URL by default — repoint it at the reachable host.
  return rewriteBackendHost(url)
}
