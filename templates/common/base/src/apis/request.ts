import axios from 'axios'

const timeout = Number(import.meta.env.VITE_TIMEOUT)

export const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: Number.isFinite(timeout) && timeout > 0 ? timeout : 30_000,
})
