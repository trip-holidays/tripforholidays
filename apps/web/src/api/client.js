// Public API client → Cloudflare Worker. Plain fetch (no axios, no auth).
const BASE = import.meta.env.VITE_API_BASE_URL || '/api'

async function get(path, params) {
  const qs = params
    ? '?' + new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
      )
    : ''
  const res = await fetch(`${BASE}${path}${qs}`)
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail || `HTTP ${res.status}`)
  return res.json()
}

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail || `HTTP ${res.status}`)
  return res.json()
}

// ---- Catalog (public reads) ----
export const getPackages = (params) => get('/packages', params)
export const getPackage = (slug) => get(`/packages/${slug}`)
export const getCountries = () => get('/countries')
export const getCountry = (slug) => get(`/countries/${slug}`)
export const getContent = (page) => get(`/content/${page}`)

// ---- Enquiries (public write) ----
export const createEnquiry = (data) => post('/enquiries', data)
