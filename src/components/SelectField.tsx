import { useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, View, FlatList } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTheme } from '@/theme/ThemeContext'
import { radius } from '@/theme/colors'

interface SelectFieldProps {
  label: string
  value: string
  options: readonly string[]
  onSelect: (value: string) => void
  placeholder?: string
  error?: string
  required?: boolean
}

/** Tap-to-open modal picker (RN has no native <select>). */
export function SelectField({ label, value, options, onSelect, placeholder = 'Select…', error, required }: SelectFieldProps) {
  const { colors } = useTheme()
  const [open, setOpen] = useState(false)

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {label}
        {required ? <Text style={{ color: colors.dangerText }}> *</Text> : null}
      </Text>
      <Pressable
        onPress={() => setOpen(true)}
        style={[
          styles.control,
          { backgroundColor: colors.inputBg, borderColor: error ? colors.dangerBorder : colors.inputBorder },
        ]}
      >
        <Text style={{ color: value ? colors.text : colors.textMuted, fontSize: 15 }}>{value || placeholder}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
      </Pressable>
      {error ? <Text style={[styles.errorText, { color: colors.dangerText }]}>{error}</Text> : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>{label}</Text>
            <FlatList
              data={options as string[]}
              keyExtractor={(item) => item}
              renderItem={({ item }) => {
                const active = item === value
                return (
                  <Pressable
                    onPress={() => {
                      onSelect(item)
                      setOpen(false)
                    }}
                    style={[styles.option, { borderColor: colors.tableRowBorder }, active && { backgroundColor: colors.navActiveBg }]}
                  >
                    <Text style={{ color: active ? colors.navActiveText : colors.text, fontSize: 15, fontWeight: active ? '600' : '400' }}>
                      {item}
                    </Text>
                    {active ? <Ionicons name="checkmark" size={18} color={colors.navActiveText} /> : null}
                  </Pressable>
                )
              }}
            />
          </View>
        </Pressable>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  field: { marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  control: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 13,
  },
  errorText: { fontSize: 12, marginTop: 4 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  sheet: { borderWidth: 1, borderRadius: radius.lg, padding: 16, maxHeight: '70%' },
  sheetTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderRadius: radius.sm,
  },
})
