import type { ReactNode } from 'react'
import { ScrollView, StyleSheet, View, RefreshControl } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/theme/ThemeContext'

interface ScreenProps {
  children: ReactNode
  /** Wrap content in a ScrollView (default true). */
  scroll?: boolean
  refreshing?: boolean
  onRefresh?: () => void
  /** Extra bottom padding, e.g. to clear the tab bar. */
  contentBottomPadding?: number
}

/**
 * Themed page wrapper: fills the background and applies safe-area padding on
 * all edges so content never sits under the status bar or home indicator.
 */
export function Screen({ children, scroll = true, refreshing, onRefresh, contentBottomPadding = 24 }: ScreenProps) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()

  const padding = {
    // Clear the status bar / notch, then add a little breathing room.
    paddingTop: insets.top + 12,
    paddingLeft: insets.left + 16,
    paddingRight: insets.right + 16,
    paddingBottom: contentBottomPadding + insets.bottom,
  }

  if (!scroll) {
    return <View style={[styles.fill, { backgroundColor: colors.page }, padding]}>{children}</View>
  }

  return (
    <View style={[styles.fill, { backgroundColor: colors.page }]}>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={padding}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
})
