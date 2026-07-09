import type { ReactNode } from 'react'
import { View, StyleSheet, type ViewStyle, type StyleProp } from 'react-native'
import { useTheme } from '@/theme/ThemeContext'
import { radius } from '@/theme/colors'

interface GlassCardProps {
  children: ReactNode
  style?: StyleProp<ViewStyle>
  /** Remove inner padding (for tables / full-bleed content). */
  noPadding?: boolean
}

export function GlassCard({ children, style, noPadding }: GlassCardProps) {
  const { colors, theme } = useTheme()
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.cardBorder,
          padding: noPadding ? 0 : 18,
          shadowOpacity: theme === 'dark' ? 0.4 : 0.08,
        },
        style,
      ]}
    >
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    elevation: 4,
  },
})
