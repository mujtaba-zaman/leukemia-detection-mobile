import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import { uploadImageFile } from './uploadImageApi'
import { detectCancer } from './detectCancer'
import type { DetectionResult, PatientInfo, PickedImage } from '@/types'

export interface UploadUser {
  uid: string
  email: string
  name: string
}

export interface UploadAnalyzeResult {
  id: string
  imageUrl: string
  result: DetectionResult
}

export async function uploadAndAnalyze(
  image: PickedImage,
  user: UploadUser,
  patient: PatientInfo,
): Promise<UploadAnalyzeResult> {
  if (!db) throw new Error('Firestore is not available')

  const imageUrl = await uploadImageFile(image)
  const result = await detectCancer(image)

  const docRef = await addDoc(collection(db, 'uploads'), {
    userId: user.uid,
    userEmail: user.email,
    userName: user.name || user.email,
    imageUrl,
    patient,
    result,
    createdAt: serverTimestamp(),
  })

  await addDoc(collection(db, 'activity'), {
    type: 'image_uploaded',
    userId: user.uid,
    userName: user.name || user.email,
    userEmail: user.email,
    imageUrl,
    resultCategory: result.category,
    uploadId: docRef.id,
    createdAt: serverTimestamp(),
  })

  return { id: docRef.id, imageUrl, result }
}
