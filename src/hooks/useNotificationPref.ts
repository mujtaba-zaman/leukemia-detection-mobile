import { useCallback, useEffect, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

const KEY = 'lds-notifications-enabled'

/** Local notification on/off preference, persisted in AsyncStorage. */
export function useNotificationPref() {
  const [enabled, setEnabled] = useState(true)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === 'false') setEnabled(false)
        setHydrated(true)
      })
      .catch(() => setHydrated(true))
  }, [])

  const toggle = useCallback((next: boolean) => {
    setEnabled(next)
    AsyncStorage.setItem(KEY, next ? 'true' : 'false').catch(() => {})
  }, [])

  return { enabled, toggle, hydrated }
}
