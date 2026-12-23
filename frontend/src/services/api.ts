import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  timeout: 5_000,
  headers: {
    Accept: 'application/json',
  },
})
