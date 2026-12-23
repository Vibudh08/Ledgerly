import { useEffect, useState } from 'react'
import { getHealth, type HealthResponse } from '../services/healthService'

interface HealthState {
  data: HealthResponse | null
  error: Error | null
  isLoading: boolean
}

export function useHealth(): HealthState {
  const [state, setState] = useState<HealthState>({
    data: null,
    error: null,
    isLoading: true,
  })

  useEffect(() => {
    let isCurrent = true

    getHealth()
      .then((data) => {
        if (isCurrent) setState({ data, error: null, isLoading: false })
      })
      .catch((error: unknown) => {
        if (!isCurrent) return
        setState({
          data: null,
          error: error instanceof Error ? error : new Error('The API request failed.'),
          isLoading: false,
        })
      })

    return () => {
      isCurrent = false
    }
  }, [])

  return state
}
