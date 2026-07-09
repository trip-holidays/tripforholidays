/**
 * Data layer. Two implementations behind one interface:
 *   - DEV_MODE=true  -> in-memory store (no Google needed; for local testing)
 *   - otherwise      -> Google Sheets REST API via a service account
 *
 * Public interface: list, get, append, update, remove, getContent, setContent.
 */
import { importPKCS8, SignJWT } from 'jose'
import { getCollection } from '../schema.js'
import { DEV_DB, DEV_CONTENT } from './dev-data.js'

/* ------------------------- (de)serialization ------------------------- */

function cellToValue(col, raw, s) {
  if (s.numbers?.includes(col)) return raw === '' || raw == null ? null : Number(raw)
  if (s.booleans?.includes(col)) return raw === true || raw === 'TRUE' || raw === 'true'
  if (s.lists?.includes(col)) return raw ? String(raw).split('|').filter(Boolean) : []
  if (s.json?.includes(col)) {
    if (!raw) return []
    try { return JSON.parse(raw) } catch { return [] }
  }
  return raw ?? ''
}

function valueToCell(col, val, s) {
  if (s.booleans?.includes(col)) return val ? 'TRUE' : 'FALSE'
  if (s.lists?.includes(col)) return Array.isArray(val) ? val.join('|') : (val || '')
  if (s.json?.includes(col)) return JSON.stringify(val ?? [])
  if (val == null) return ''
  return String(val)
}

function rowToObject(headers, row, s) {
  const obj = {}
  headers.forEach((h, i) => {
    obj[h] = cellToValue(h, row[i], s)
  })
  return obj
}

function objectToRow(obj, s) {
  return s.columns.map((c) => valueToCell(c, obj[c], s))
}

/* ------------------------- Google auth (service account) ------------------------- */

async function getAccessToken(env) {
  const cacheKey = 'google:access_token'
  const cached = await env.CONTENT_CACHE.get(cacheKey)
  if (cached) return cached

  const creds = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON)
  const key = await importPKCS8(creds.private_key, 'RS256')
  const assertion = await new SignJWT({
    scope: 'https://www.googleapis.com/auth/spreadsheets',
  })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuer(creds.client_email)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(key)

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  })
  if (!res.ok) throw new Error(`Google token error: ${await res.text()}`)
  const { access_token, expires_in } = await res.json()
  // Cache a little under the real expiry.
  await env.CONTENT_CACHE.put(cacheKey, access_token, {
    expirationTtl: Math.max(60, (expires_in || 3600) - 120),
  })
  return access_token
}

async function sheetsFetch(env, path, init = {}) {
  const token = await getAccessToken(env)
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${env.GOOGLE_SHEET_ID}${path}`
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      ...(init.headers || {}),
    },
  })
  if (!res.ok) throw new Error(`Sheets API ${res.status}: ${await res.text()}`)
  return res.json()
}

// Read an entire tab as [headers, ...rows].
async function readTab(env, tab) {
  const data = await sheetsFetch(env, `/values/${encodeURIComponent(tab)}`)
  const values = data.values || []
  return { headers: values[0] || [], rows: values.slice(1) }
}

/* ------------------------- collection operations ------------------------- */

export async function list(env, name) {
  const s = getCollection(name)
  if (!s) throw new HttpError(404, `Unknown collection: ${name}`)

  if (env.DEV_MODE === 'true') {
    return [...(DEV_DB[name] || [])]
  }
  const { headers, rows } = await readTab(env, s.tab)
  return rows
    .filter((r) => r.length && r[headers.indexOf(s.idField)] !== '')
    .map((r) => rowToObject(headers, r, s))
}

export async function get(env, name, idOrSlug) {
  const s = getCollection(name)
  const all = await list(env, name)
  const match = all.find(
    (o) =>
      String(o[s.idField]) === String(idOrSlug) ||
      (s.slugField && o[s.slugField] === idOrSlug),
  )
  if (!match) throw new HttpError(404, 'Not found')
  return match
}

function nextId(items, idField) {
  return items.reduce((max, o) => Math.max(max, Number(o[idField]) || 0), 0) + 1
}

export async function append(env, name, payload) {
  const s = getCollection(name)
  const all = await list(env, name)
  const record = { ...payload, [s.idField]: nextId(all, s.idField) }

  if (env.DEV_MODE === 'true') {
    DEV_DB[name] = [...all, record]
    return record
  }
  await sheetsFetch(
    env,
    `/values/${encodeURIComponent(s.tab)}!A1:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    { method: 'POST', body: JSON.stringify({ values: [objectToRow(record, s)] }) },
  )
  return record
}

export async function update(env, name, id, patch) {
  const s = getCollection(name)

  if (env.DEV_MODE === 'true') {
    const items = DEV_DB[name] || []
    const idx = items.findIndex((o) => String(o[s.idField]) === String(id))
    if (idx === -1) throw new HttpError(404, 'Not found')
    items[idx] = { ...items[idx], ...patch, [s.idField]: items[idx][s.idField] }
    return items[idx]
  }

  const { headers, rows } = await readTab(env, s.tab)
  const idCol = headers.indexOf(s.idField)
  const rowIdx = rows.findIndex((r) => String(r[idCol]) === String(id))
  if (rowIdx === -1) throw new HttpError(404, 'Not found')
  const current = rowToObject(headers, rows[rowIdx], s)
  const merged = { ...current, ...patch, [s.idField]: current[s.idField] }
  const sheetRow = rowIdx + 2 // +1 header, +1 to 1-based
  await sheetsFetch(
    env,
    `/values/${encodeURIComponent(s.tab)}!A${sheetRow}?valueInputOption=RAW`,
    { method: 'PUT', body: JSON.stringify({ values: [objectToRow(merged, s)] }) },
  )
  return merged
}

export async function remove(env, name, id) {
  const s = getCollection(name)

  if (env.DEV_MODE === 'true') {
    DEV_DB[name] = (DEV_DB[name] || []).filter(
      (o) => String(o[s.idField]) !== String(id),
    )
    return
  }

  // Find the row, then delete that dimension via batchUpdate.
  const meta = await sheetsFetch(env, '')
  const sheet = meta.sheets.find((sh) => sh.properties.title === s.tab)
  if (!sheet) throw new HttpError(404, 'Tab not found')
  const { headers, rows } = await readTab(env, s.tab)
  const idCol = headers.indexOf(s.idField)
  const rowIdx = rows.findIndex((r) => String(r[idCol]) === String(id))
  if (rowIdx === -1) throw new HttpError(404, 'Not found')
  const startIndex = rowIdx + 1 // account for header row (0-based dimension index)
  await sheetsFetch(env, ':batchUpdate', {
    method: 'POST',
    body: JSON.stringify({
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId: sheet.properties.sheetId,
              dimension: 'ROWS',
              startIndex,
              endIndex: startIndex + 1,
            },
          },
        },
      ],
    }),
  })
}

/* ------------------------- singleton content pages ------------------------- */

export async function getContent(env, page) {
  if (env.DEV_MODE === 'true') {
    return { ...(DEV_CONTENT[page] || {}) }
  }
  const { rows } = await readTab(env, page) // key | value
  const out = {}
  for (const [key, value] of rows) {
    if (!key) continue
    try {
      out[key] = JSON.parse(value)
    } catch {
      out[key] = value
    }
  }
  return out
}

export async function setContent(env, page, kv) {
  if (env.DEV_MODE === 'true') {
    DEV_CONTENT[page] = { ...(DEV_CONTENT[page] || {}), ...kv }
    return DEV_CONTENT[page]
  }
  // Upsert each key/value pair (simple: rewrite whole tab).
  const rows = Object.entries(kv).map(([k, v]) => [
    k,
    typeof v === 'string' ? v : JSON.stringify(v),
  ])
  await sheetsFetch(
    env,
    `/values/${encodeURIComponent(page)}?valueInputOption=RAW`,
    { method: 'PUT', body: JSON.stringify({ range: page, values: [['key', 'value'], ...rows] }) },
  )
  return kv
}

/* ------------------------- helper error ------------------------- */

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
