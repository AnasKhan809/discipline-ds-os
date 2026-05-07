/**
 * Axios instance with interceptors.
 * Base URL: /api (proxied to FastAPI in dev, env var in prod)
 */
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
})

// Re-attach token on page reload from zustand persist
const stored = JSON.parse(localStorage.getItem('ds-os-store') || '{}')
if (stored?.state?.token) {
  api.defaults.headers.common['Authorization'] = `Bearer ${stored.state.token}`
}

// Response interceptor — auto-logout on 401
api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('ds-os-store')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api
