import { BASE } from './client'

// JWT-mode login. (In Cloudflare Access mode, login is handled by Access SSO and
// this call is unused.)
export const login = (username, password) =>
  fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  }).then(async (res) => {
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      const err = new Error(body.detail || 'Login failed')
      err.response = { data: body }
      throw err
    }
    return res.json()
  })
