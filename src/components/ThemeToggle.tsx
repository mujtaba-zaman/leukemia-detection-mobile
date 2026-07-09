import { useEffect } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import { useTheme } from '@/theme/ThemeContext'

const TRACK_W = 72
const TRACK_H = 38
const BORDER = 1
const KNOB = 28
// Equal gap on every side, measured inside the track's border → perfectly centered.
const GAP = (TRACK_H - BORDER * 2 - KNOB) / 2

/** Sun/Moon pill toggle. Tapping anywhere on the pill flips the theme. */
export function ThemeToggle() {
  const { theme, toggleTheme, colors } = useTheme()
  const isDark = theme === 'dark'

  // Knob travels from the left gap to the right edge minus its own width and gap.
  const travel = TRACK_W - BORDER * 2 - KNOB - GAP * 2
  const x = useSharedValue(isDark ? travel : 0)
  useEffect(() => {
    x.value = withSpring(isDark ? travel : 0, { stiffness: 420, damping: 34, mass: 0.7 })
  }, [isDark, travel, x])

  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }))

  return (
    <Pressable
      onPress={toggleTheme}
      accessibilityRole="switch"
      accessibilityState={{ checked: isDark }}
      accessibilityLabel="Toggle dark mode"
      style={[styles.track, { backgroundColor: colors.pageSecondary, borderColor: colors.cardBorder }]}
    >
      {/* Sliding knob */}
      <Animated.View
        style={[
          styles.knob,
          { width: KNOB, height: KNOB, borderRadius: KNOB / 2, backgroundColor: colors.card, borderColor: colors.cardBorder },
          knobStyle,
        ]}
      />
      {/* Icons sit above the knob and just indicate the two ends. */}
      <View style={styles.iconHalf} pointerEvents="none">
        <Ionicons name="sunny" size={17} color={!isDark ? colors.btnPrimary : colors.textMuted} />
      </View>
      <View style={styles.iconHalf} pointerEvents="none">
        <Ionicons name="moon" size={15} color={isDark ? colors.accent : colors.textMuted} />
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    borderWidth: BORDER,
    paddingHorizontal: GAP,
  },
  knob: {
    position: 'absolute',
    left: GAP,
    top: GAP,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  iconHalf: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
