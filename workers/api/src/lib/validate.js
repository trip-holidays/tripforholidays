/** Minimal request validation helpers (no external schema lib needed). */
import { HttpError } from './sheets.js'

export function requireFields(obj, fields) {
  const missing = fields.filter(
    (f) => obj[f] === undefined || obj[f] === null || obj[f] === '',
  )
  if (missing.length) {
    throw new HttpError(400, `Missing required field(s): ${missing.join(', ')}`)
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEnquiry(body) {
  requireFields(body, ['name', 'email'])
  if (!EMAIL_RE.test(body.email)) {
    throw new HttpError(400, 'Invalid email address')
  }
  return {
    name: String(body.name).slice(0, 150),
    email: String(body.email).slice(0, 200),
    phone: String(body.phone || '').slice(0, 30),
    package_id: body.package_id ? Number(body.package_id) : '',
    travel_date: body.travel_date || '',
    num_travelers: Number(body.num_travelers) || 1,
    message: String(body.message || '').slice(0, 2000),
    status: 'New',
    created_at: new Date().toISOString(),
  }
}

// Whitelist writable fields for a package (prevents client from setting id/slug junk).
export function cleanPackage(body) {
  const allow = [
    'title', 'slug', 'country_id', 'state', 'price', 'duration_days',
    'duration_nights', 'cover_url', 'gallery_urls', 'summary', 'description',
    'highlights', 'inclusions', 'exclusions', 'itinerary', 'is_featured', 'is_active',
  ]
  const out = {}
  for (const k of allow) if (k in body) out[k] = body[k]
  out.updated_at = new Date().toISOString().slice(0, 10)
  return out
}
