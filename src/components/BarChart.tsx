import { StyleSheet, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useTheme } from '@/theme/ThemeContext'
import { radius } from '@/theme/colors'
import type { PredictionBin } from '@/types'

/** Lightweight horizontal bar chart for class probabilities (no chart lib needed). */
export function ProbabilityBars({ data }: { data: PredictionBin[] }) {
  const { colors } = useTheme()
  const max = Math.max(100, ...data.map((d) => d.value))

  return (
    <View style={styles.wrap}>
      {data.map((d) => (
        <View key={d.name} style={styles.rowWrap}>
          <View style={styles.labelRow}>
            <Text style={[styles.name, { color: colors.textSecondary }]}>{d.name}</Text>
            <Text style={[styles.value, { color: colors.text }]}>{d.value}%</Text>
          </View>
          <View style={[styles.track, { backgroundColor: colors.pageSecondary }]}>
            <LinearGradient
              colors={[colors.barStart, colors.barEnd]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.fill, { width: `${Math.max(2, (d.value / max) * 100)}%` }]}
            />
          </View>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: 14, marginTop: 8 },
  rowWrap: { gap: 6 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { fontSize: 13, fontWeight: '600' },
  value: { fontSize: 13, fontWeight: '700', fontVariant: ['tabular-nums'] },
  track: { height: 10, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
})
