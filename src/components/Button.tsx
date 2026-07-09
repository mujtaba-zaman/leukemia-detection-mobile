import type { ReactNode } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useTheme } from '@/theme/ThemeContext'
import { radius } from '@/theme/colors'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

interface ButtonProps {
  children: ReactNode
  onPress?: () => void
  variant?: Variant
  disabled?: boolean
  loading?: boolean
  /** Optional leading icon element. */
  icon?: ReactNode
  fullWidth?: boolean
  style?: StyleProp<ViewStyle>
}

export function Button({
  children,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  icon,
  fullWidth,
  style,
}: ButtonProps) {
  const { colors, theme } = useTheme()
  const isDisabled = disabled || loading

  const content = (
    <View style={styles.row}>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.btnPrimaryText : colors.text} size="small" />
      ) : (
        icon
      )}
      <Text
        style={[
          styles.label,
          {
            color:
              variant === 'primary'
                ? colors.btnPrimaryText
                : variant === 'danger'
                  ? colors.dangerText
                  : colors.text,
          },
        ]}
      >
        {children}
      </Text>
    </View>
  )

  const baseStyle: StyleProp<ViewStyle> = [
    styles.base,
    fullWidth && styles.fullWidth,
    { opacity: isDisabled ? 0.5 : 1 },
    style,
  ]

  if (variant === 'primary') {
    return (
      <Pressable onPress={onPress} disabled={isDisabled} style={({ pressed }) => [baseStyle, pressed && styles.pressed]}>
        <LinearGradient
          colors={theme === 'dark' ? colors.primaryGradient : [colors.btnPrimary, colors.btnPrimaryHover]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          {content}
        </LinearGradient>
      </Pressable>
    )
  }

  const bg =
    variant === 'secondary' ? colors.btnSecondary : variant === 'danger' ? colors.dangerBg : 'transparent'
  const borderColor = variant === 'ghost' ? colors.inputBorder : variant === 'danger' ? colors.dangerBorder : 'transparent'

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        baseStyle,
        styles.solid,
        { backgroundColor: bg, borderColor, borderWidth: 1 },
        pressed && styles.pressed,
      ]}
    >
      {content}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, overflow: 'hidden' },
  fullWidth: { alignSelf: 'stretch' },
  gradient: { paddingVertical: 13, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  solid: { paddingVertical: 12, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  label: { fontSize: 15, fontWeight: '600' },
  pressed: { opacity: 0.85 },
})
