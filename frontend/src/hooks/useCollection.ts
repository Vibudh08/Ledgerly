import { useCallback, useEffect, useState } from 'react'
import { getApiErrorMessage } from '../services/errorMessage'

export function useCollection<T>(loadItems: () => Promise<T[]>) {
  const [items, setItems] = useState<T[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      setItems(await loadItems())
    } catch (cause) {
      setError(getApiErrorMessage(cause, 'Unable to load records.'))
    } finally {
      setIsLoading(false)
    }
  }, [loadItems])

  useEffect(() => {
    void reload()
  }, [reload])

  return { items, isLoading, error, reload }
}
