import { useState, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextStyle,
  type StyleProp,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTheme } from '@/theme/ThemeContext'
import { radius } from '@/theme/colors'

/** Screen heading + subtitle block used at the top of every page. */
export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const { colors } = useTheme()
  return (
    <View style={styles.header}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      {subtitle ? <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text> : null}
    </View>
  )
}

export function SectionLabel({ children }: { children: ReactNode }) {
  const { colors } = useTheme()
  return <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>{children}</Text>
}

export function ThemedText({
  children,
  variant = 'body',
  style,
}: {
  children: ReactNode
  variant?: 'body' | 'secondary' | 'muted'
  style?: StyleProp<TextStyle>
}) {
  const { colors } = useTheme()
  const color = variant === 'secondary' ? colors.textSecondary : variant === 'muted' ? colors.textMuted : colors.text
  return <Text style={[{ color, fontSize: 14 }, style]}>{children}</Text>
}

interface FieldProps {
  label: string
  value: string
  onChangeText: (t: string) => void
  placeholder?: string
  error?: string
  secureTextEntry?: boolean
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad'
  autoCapitalize?: 'none' | 'sentences' | 'words'
  multiline?: boolean
  editable?: boolean
  required?: boolean
  icon?: ReactNode
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  secureTextEntry,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  multiline,
  editable = true,
  required,
  icon,
}: FieldProps) {
  const { colors } = useTheme()
  // Password fields start hidden; the eye button toggles visibility.
  const [reveal, setReveal] = useState(false)
  const isSecure = !!secureTextEntry && !reveal

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {label}
        {required ? <Text style={{ color: colors.dangerText }}> *</Text> : null}
      </Text>
      <View
        style={[
          styles.inputWrap,
          {
            backgroundColor: colors.inputBg,
            borderColor: error ? colors.dangerBorder : colors.inputBorder,
            opacity: editable ? 1 : 0.7,
          },
          multiline && styles.inputWrapMultiline,
        ]}
      >
        {icon ? <View style={styles.inputIcon}>{icon}</View> : null}
        <TextInput
          style={[styles.input, { color: colors.text }, multiline && styles.inputMultiline]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={isSecure}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          // Autocorrect on email/password fields can insert stray characters — disable it there.
          autoCorrect={autoCapitalize === 'none' ? false : undefined}
          spellCheck={autoCapitalize === 'none' ? false : undefined}
          multiline={multiline}
          editable={editable}
        />
        {secureTextEntry ? (
          <Pressable
            onPress={() => setReveal((r) => !r)}
            hitSlop={8}
            accessibilityLabel={reveal ? 'Hide password' : 'Show password'}
            style={styles.eyeBtn}
          >
            <Ionicons name={reveal ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={[styles.errorText, { color: colors.dangerText }]}>{error}</Text> : null}
    </View>
  )
}

/** Inline banner for errors / info. */
export function Banner({ type = 'error', children }: { type?: 'error' | 'info'; children: ReactNode }) {
  const { colors } = useTheme()
  const bg = type === 'error' ? colors.dangerBg : colors.navActiveBg
  const border = type === 'error' ? colors.dangerBorder : colors.cardBorder
  const text = type === 'error' ? colors.dangerText : colors.textSecondary
  return (
    <View style={[styles.banner, { backgroundColor: bg, borderColor: border }]}>
      <Text style={[styles.bannerText, { color: text }]}>{children}</Text>
    </View>
  )
}

export function FullScreenLoader({ label }: { label?: string }) {
  const { colors } = useTheme()
  return (
    <View style={[styles.loader, { backgroundColor: colors.page }]}>
      <ActivityIndicator size="large" color={colors.accent} />
      {label ? <Text style={[styles.loaderLabel, { color: colors.textSecondary }]}>{label}</Text> : null}
    </View>
  )
}

/** Small rounded pill (e.g. confidence %). */
export function Pill({ children }: { children: ReactNode }) {
  const { colors } = useTheme()
  return (
    <View style={[styles.pill, { backgroundColor: colors.pageSecondary, borderColor: colors.cardBorder }]}>
      <Text style={[styles.pillText, { color: colors.accent }]}>{children}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  header: { marginBottom: 20 },
  title: { fontSize: 26, fontWeight: '700', letterSpacing: -0.3 },
  subtitle: { fontSize: 14, marginTop: 4 },
  sectionLabel: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 },
  field: { marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
  },
  inputWrapMultiline: { alignItems: 'flex-start', paddingVertical: 4 },
  inputIcon: { marginRight: 8 },
  eyeBtn: { paddingLeft: 8, paddingVertical: 4 },
  input: { flex: 1, paddingVertical: 12, fontSize: 15 },
  inputMultiline: { minHeight: 80, textAlignVertical: 'top' },
  errorText: { fontSize: 12, marginTop: 4 },
  banner: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12 },
  bannerText: { fontSize: 13 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loaderLabel: { fontSize: 14 },
  pill: { borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 5 },
  pillText: { fontSize: 14, fontWeight: '700' },
})
