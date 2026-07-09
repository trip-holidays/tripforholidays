// Admin API client → Cloudflare Worker. Attaches the bearer token (JWT mode).
// In Cloudflare Access mode the Access cookie is sent automatically and this
// header is simply ignored by the Worker.
const BASE = import.meta.env.VITE_API_BASE_URL || '/api'

function authHeaders(extra = {}) {
  const token = localStorage.getItem('access_token')
  return { ...extra, ...(token ? { Authorization: `Bearer ${token}` } : {}) }
}

async function handle(res) {
  if (res.status === 401) {
    localStorage.clear()
    if (!location.pathname.startsWith('/login')) location.href = '/login'
    throw new Error('Unauthorized')
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    const err = new Error(body.detail || `HTTP ${res.status}`)
    err.response = { data: body, status: res.status }
    throw err
  }
  return res.status === 204 ? null : res.json()
}

export const api = {
  get: (path) => fetch(`${BASE}${path}`, { headers: authHeaders() }).then(handle),
  post: (path, body) =>
    fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body),
    }).then(handle),
  put: (path, body) =>
    fetch(`${BASE}${path}`, {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body),
    }).then(handle),
  del: (path) =>
    fetch(`${BASE}${path}`, { method: 'DELETE', headers: authHeaders() }).then(handle),
}

export { BASE }
