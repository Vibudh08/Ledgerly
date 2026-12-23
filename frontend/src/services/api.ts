import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  timeout: 50_000,
  headers: {
    Accept: 'application/json',
  },
})

const pendingReads = new Map<string, Promise<unknown>>()

export function getApiData(path: string, params?: Readonly<Record<string, string>>): Promise<unknown> {
  const key = `${path}:${JSON.stringify(params ?? {})}`
  const pending = pendingReads.get(key)
  if (pending) return pending

  const request = api.get<unknown>(path, params ? { params } : undefined).then((response) => response.data)
  pendingReads.set(key, request)
  const clear = () => {
    if (pendingReads.get(key) === request) pendingReads.delete(key)
  }
  void request.then(clear, clear)
  return request
}

export function invalidateApiReads(): void {
  pendingReads.clear()
}
