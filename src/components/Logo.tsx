import { useEffect } from 'react'
import { Image, StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated'
import { useTheme } from '@/theme/ThemeContext'

const LOGO_SRC = require('../../assets/brand/lds-logo.png')

type Size = 'nav' | 'page' | 'auth'

const DIMS: Record<Size, { logo: number; pad: number; border: number }> = {
  nav: { logo: 40, pad: 5, border: 2 },
  page: { logo: 120, pad: 10, border: 3 },
  auth: { logo: 168, pad: 13, border: 3 },
}

/**
 * LDS brand mark. Mirrors the web capsule: a frosted-white chip wrapped by a
 * rotating gradient "border trail" (dark → cyan/violet/blue, light → red),
 * matching `.lds-logo-frame-*` from the web index.css.
 */
export function Logo({ size = 'nav' }: { size?: Size }) {
  const { theme } = useTheme()
  const { logo, pad, border } = DIMS[size]
  const inner = logo + pad * 2
  const frame = inner + border * 2
  // Rotating layer must be big enough to cover the frame's corners.
  const spinSize = frame * 1.5

  const angle = useSharedValue(0)
  useEffect(() => {
    angle.value = withRepeat(withTiming(360, { duration: 5000, easing: Easing.linear }), -1, false)
    return () => cancelAnimation(angle)
  }, [angle])

  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }] }))

  // Dim track + a bright "train" segment sweeping around (like the web conic gradient).
  const trail =
    theme === 'dark'
      ? (['rgba(0,194,255,0.04)', 'rgba(59,130,246,0.35)', '#00c2ff', '#8b5cf6', '#3b82f6', 'rgba(0,194,255,0.04)'] as const)
      : (['rgba(199,28,28,0.04)', 'rgba(239,68,68,0.35)', '#ef4444', '#ff6b6b', '#c71c1c', 'rgba(199,28,28,0.04)'] as const)

  return (
    <View style={styles.center}>
      <View style={[styles.frame, { width: frame, height: frame, borderRadius: frame / 3.2 }]}>
        {/* Rotating gradient border trail (clipped by the frame). */}
        <Animated.View style={[styles.spin, { width: spinSize, height: spinSize, marginLeft: -spinSize / 2, marginTop: -spinSize / 2 }, spinStyle]}>
          <LinearGradient
            colors={trail}
            locations={[0, 0.42, 0.47, 0.52, 0.57, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        {/* Frosted-white inner chip holding the logo (opaque so no gradient bleeds through). */}
        <View
          style={[
            styles.inner,
            { width: inner, height: inner, borderRadius: inner / 3.2, padding: pad, backgroundColor: '#ffffff' },
          ]}
        >
          <Image source={LOGO_SRC} style={{ width: logo, height: logo }} resizeMode="contain" />
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  frame: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  spin: { position: 'absolute', left: '50%', top: '50%' },
  inner: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
})
