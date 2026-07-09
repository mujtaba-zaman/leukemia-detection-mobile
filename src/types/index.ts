import type { Timestamp } from 'firebase/firestore'

export type LeukemiaClassCode = 'ALL' | 'AML' | 'CLL' | 'CML' | 'Healthy'

export type UserRole = 'user' | 'admin'

/** Account approval state. Missing on legacy docs → treated as 'approved'. */
export type UserStatus = 'pending' | 'approved' | 'rejected' | 'removed'

/** Firestore `users/{uid}` document shape */
export interface UserProfile {
  id: string
  uid: string
  name: string
  email: string
  role: UserRole
  status?: UserStatus
  createdAt?: Timestamp
}

/** Patient demographics for analysis reports (stored with each upload). */
export interface PatientInfo {
  fullName: string
  patientId: string
  age: number
  gender: string
  bloodGroup: string
  contactNumber: string
  hospitalName: string
  /** ISO date string YYYY-MM-DD */
  testDate: string
  doctorName?: string
  symptomsNotes?: string
}

/** Prediction bucket for charts */
export interface PredictionBin {
  name: string
  value: number
}

/** Full model output for a blood-smear analysis */
export interface DetectionResult {
  category: string
  categoryLabel: string
  confidence: number
  stage: string | null
  heatmapUrl: string | null
  predictions: PredictionBin[]
}

/** Firestore `uploads/{id}` document */
export interface UploadRecord {
  id: string
  userId: string
  userEmail?: string
  userName?: string
  imageUrl: string
  result: DetectionResult
  patient?: PatientInfo
  createdAt?: Timestamp
}

export interface UploadFirestoreRow {
  id: string
  userId?: string
  userEmail?: string
  userName?: string
  imageUrl?: string
  result?: Partial<DetectionResult> & { category?: string }
  patient?: PatientInfo
  createdAt?: Timestamp
}

export interface ActivityRecord {
  id: string
  type: 'user_registered' | 'image_uploaded'
  userId?: string
  userName?: string
  userEmail?: string
  imageUrl?: string
  resultCategory?: string
  uploadId?: string
  createdAt?: Timestamp
}

/** Local file selected from the picker, ready for multipart upload. */
export interface PickedImage {
  uri: string
  mimeType: string
  fileName: string
}
