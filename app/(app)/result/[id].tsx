import { useLocalSearchParams } from 'expo-router'
import { ResultDetailView } from '@/components/ResultDetailView'

export default function UserResultDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <ResultDetailView id={id} backLabel="Back to results" />
}
