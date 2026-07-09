import { View } from 'react-native'
import { Field } from '@/components/ui'
import { SelectField } from '@/components/SelectField'
import { BLOOD_GROUPS, GENDERS, type PatientFormState } from '@/utils/patientForm'

interface Props {
  value: PatientFormState
  errors: Record<string, string>
  onChange: (patch: Partial<PatientFormState>) => void
}

export function PatientForm({ value, errors, onChange }: Props) {
  return (
    <View>
      <Field
        label="Full name"
        required
        value={value.fullName}
        onChangeText={(t) => onChange({ fullName: t })}
        placeholder="As on medical record"
        autoCapitalize="words"
        error={errors.fullName}
      />
      <Field
        label="Patient ID"
        required
        value={value.patientId}
        onChangeText={(t) => onChange({ patientId: t })}
        placeholder="Unique ID or MRN"
        autoCapitalize="none"
        error={errors.patientId}
      />
      <Field
        label="Age"
        required
        value={value.age}
        onChangeText={(t) => onChange({ age: t.replace(/\D/g, '') })}
        placeholder="Years (whole number)"
        keyboardType="numeric"
        error={errors.age}
      />
      <SelectField
        label="Gender"
        required
        value={value.gender}
        options={GENDERS}
        onSelect={(v) => onChange({ gender: v })}
        error={errors.gender}
      />
      <SelectField
        label="Blood group"
        required
        value={value.bloodGroup}
        options={BLOOD_GROUPS}
        onSelect={(v) => onChange({ bloodGroup: v })}
        error={errors.bloodGroup}
      />
      <Field
        label="Contact number"
        required
        value={value.contactNumber}
        onChangeText={(t) => onChange({ contactNumber: t })}
        placeholder="+92 300 1234567"
        keyboardType="phone-pad"
        error={errors.contactNumber}
      />
      <Field
        label="Hospital / laboratory"
        required
        value={value.hospitalName}
        onChangeText={(t) => onChange({ hospitalName: t })}
        placeholder="Facility name"
        error={errors.hospitalName}
      />
      <Field
        label="Test date"
        required
        value={value.testDate}
        onChangeText={(t) => onChange({ testDate: t })}
        placeholder="YYYY-MM-DD"
        keyboardType="numeric"
        error={errors.testDate}
      />
      <Field
        label="Doctor name (optional)"
        value={value.doctorName}
        onChangeText={(t) => onChange({ doctorName: t })}
        placeholder="Referring physician"
        autoCapitalize="words"
      />
      <Field
        label="Symptoms / notes (optional)"
        value={value.symptomsNotes}
        onChangeText={(t) => onChange({ symptomsNotes: t })}
        placeholder="Clinical notes, symptoms, or specimen context"
        multiline
      />
    </View>
  )
}
