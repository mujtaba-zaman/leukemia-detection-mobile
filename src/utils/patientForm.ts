import type { PatientInfo } from '@/types'

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const
export const GENDERS = ['Male', 'Female', 'Other'] as const

export interface PatientFormState {
  fullName: string
  patientId: string
  age: string
  gender: string
  bloodGroup: string
  contactNumber: string
  hospitalName: string
  testDate: string
  doctorName: string
  symptomsNotes: string
}

export function defaultPatientFormState(): PatientFormState {
  const today = new Date().toISOString().slice(0, 10)
  return {
    fullName: '',
    patientId: '',
    age: '',
    gender: '',
    bloodGroup: '',
    contactNumber: '',
    hospitalName: '',
    testDate: today,
    doctorName: '',
    symptomsNotes: '',
  }
}

const PHONE_RE = /^[\d\s+().-]{7,20}$/

export function validatePatientForm(s: PatientFormState): {
  data: PatientInfo | null
  errors: Record<string, string>
} {
  const errors: Record<string, string> = {}

  const fullName = s.fullName.trim()
  if (!fullName) errors.fullName = 'Full name is required.'

  const patientId = s.patientId.trim()
  if (!patientId) errors.patientId = 'Patient ID is required.'
  else if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(patientId)) {
    errors.patientId = 'Use letters, numbers, dot, underscore, or hyphen (max 64 chars).'
  }

  const ageStr = s.age.trim()
  let ageNum = 0
  if (!ageStr) errors.age = 'Age is required.'
  else if (!/^\d+$/.test(ageStr)) errors.age = 'Age must use whole numbers only.'
  else {
    ageNum = parseInt(ageStr, 10)
    if (Number.isNaN(ageNum) || ageNum < 1 || ageNum > 120) errors.age = 'Enter a valid age (1–120).'
  }

  if (!s.gender.trim()) errors.gender = 'Select gender.'

  if (!s.bloodGroup.trim()) errors.bloodGroup = 'Select blood group.'
  else if (!BLOOD_GROUPS.includes(s.bloodGroup as (typeof BLOOD_GROUPS)[number])) {
    errors.bloodGroup = 'Select a valid blood group from the list.'
  }

  const contactNumber = s.contactNumber.trim()
  if (!contactNumber) errors.contactNumber = 'Contact number is required.'
  else if (!PHONE_RE.test(contactNumber)) {
    errors.contactNumber = 'Enter a valid phone number (7–20 digits/symbols).'
  }

  const hospitalName = s.hospitalName.trim()
  if (!hospitalName) errors.hospitalName = 'Hospital or laboratory name is required.'

  const testDate = s.testDate.trim()
  if (!testDate) errors.testDate = 'Test date is required.'
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(testDate) || Number.isNaN(Date.parse(testDate + 'T12:00:00'))) {
    errors.testDate = 'Pick a valid test date (YYYY-MM-DD).'
  }

  if (Object.keys(errors).length > 0) return { data: null, errors }

  const data: PatientInfo = {
    fullName,
    patientId,
    age: ageNum,
    gender: s.gender.trim(),
    bloodGroup: s.bloodGroup.trim(),
    contactNumber,
    hospitalName,
    testDate,
    doctorName: s.doctorName.trim() || undefined,
    symptomsNotes: s.symptomsNotes.trim() || undefined,
  }
  return { data, errors: {} }
}

export function isPatientFormComplete(s: PatientFormState): boolean {
  return validatePatientForm(s).data !== null
}
