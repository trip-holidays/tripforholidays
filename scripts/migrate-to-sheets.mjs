/**
 * One-time migration: existing Django SQLite data  ->  Google Sheets.
 *
 * Step 1 (Django, exports rows to JSON):
 *     cd ..                       # project root
 *     venv/Scripts/python.exe manage.py dumpdata catalog enquiries \
 *         --natural-primary --indent 2 > scripts/export.json
 *
 * Step 2 (this script writes the JSON into your Google Sheet):
 *     cd scripts && npm install
 *     export GOOGLE_SERVICE_ACCOUNT_JSON="$(cat service-account.json)"
 *     export GOOGLE_SHEET_ID="<your sheet id>"
 *     node migrate-to-sheets.mjs
 *
 * Media note: image files under /media are NOT uploaded here. Re-upload them to
 * your S3 bucket and paste the public URLs into the cover_url / gallery_urls /
 * image_url columns (or leave blank and re-upload via the admin portal).
 */
import { readFileSync } from 'node:fs'

const DRY = process.argv.includes('--dry')
const SHEET_ID = process.env.GOOGLE_SHEET_ID
const SA = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '{}')
if (!DRY && (!SHEET_ID || !SA.client_email)) {
  console.error('Set GOOGLE_SHEET_ID and GOOGLE_SERVICE_ACCOUNT_JSON env vars (or pass --dry).')
  process.exit(1)
}

// ---- Sheet layout (must match workers/api/src/schema.js) ----
const HEADERS = {
  countries: ['id', 'slug', 'name', 'image_url', 'description', 'order', 'is_active'],
  states: ['id', 'country_id', 'name', 'is_active'],
  packages: ['id', 'slug', 'title', 'country_id', 'state', 'price', 'duration_days',
    'duration_nights', 'cover_url', 'gallery_urls', 'summary', 'description',
    'highlights', 'inclusions', 'exclusions', 'itinerary', 'is_featured',
    'is_active', 'updated_at'],
  enquiries: ['id', 'created_at', 'name', 'email', 'phone', 'package_id',
    'travel_date', 'num_travelers', 'message', 'status'],
}
const pipe = (a) => (Array.isArray(a) ? a.join('|') : a || '')
const bool = (b) => (b ? 'TRUE' : 'FALSE')

// ---- Google auth ----
async function token() {
  const { importPKCS8, SignJWT } = await import('jose') // lazy: only needed for a real run
  const key = await importPKCS8(SA.private_key, 'RS256')
  const jwt = await new SignJWT({ scope: 'https://www.googleapis.com/auth/spreadsheets' })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuer(SA.client_email)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(key)
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  })
  if (!res.ok) throw new Error(await res.text())
  return (await res.json()).access_token
}

async function api(tok, path, init = {}) {
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}${path}`,
    { ...init, headers: { Authorization: `Bearer ${tok}`, 'content-type': 'application/json', ...(init.headers || {}) } },
  )
  if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`)
  return res.json()
}

async function ensureTabs(tok, names) {
  const meta = await api(tok, '')
  const existing = new Set(meta.sheets.map((s) => s.properties.title))
  const toAdd = names.filter((n) => !existing.has(n))
  if (toAdd.length) {
    await api(tok, ':batchUpdate', {
      method: 'POST',
      body: JSON.stringify({
        requests: toAdd.map((title) => ({ addSheet: { properties: { title } } })),
      }),
    })
    console.log('Created tabs:', toAdd.join(', '))
  }
}

async function writeTab(tok, tab, rows) {
  await api(tok, `/values/${encodeURIComponent(tab)}?valueInputOption=RAW`, {
    method: 'PUT',
    body: JSON.stringify({ range: tab, values: rows }),
  })
  console.log(`Wrote ${rows.length - 1} rows to "${tab}"`)
}

// ---- Transform Django dumpdata -> sheet rows ----
function build(dump) {
  const by = (m) => dump.filter((r) => r.model === m)
  const countries = by('catalog.country')
  const states = by('catalog.state')
  const packages = by('catalog.package')
  const enquiries = by('enquiries.enquiry')

  const statePk = Object.fromEntries(states.map((s) => [s.pk, s.fields.name]))

  const rows = {
    countries: [HEADERS.countries, ...countries.map((c) => [
      c.pk, c.fields.slug, c.fields.name, '', c.fields.description || '',
      c.fields.order ?? 0, bool(c.fields.is_active)])],
    states: [HEADERS.states, ...states.map((s) => [
      s.pk, s.fields.country, s.fields.name, bool(s.fields.is_active)])],
    packages: [HEADERS.packages, ...packages.map((p) => [
      p.pk, p.fields.slug, p.fields.title, p.fields.country,
      p.fields.state ? statePk[p.fields.state] || '' : '',
      p.fields.price, p.fields.duration_days, p.fields.duration_nights,
      '', '', // cover_url, gallery_urls (re-upload media separately)
      p.fields.summary || '', p.fields.description || '',
      pipe(p.fields.highlights), pipe(p.fields.inclusions), pipe(p.fields.exclusions),
      JSON.stringify(p.fields.itinerary || []),
      bool(p.fields.is_featured), bool(p.fields.is_active),
      (p.fields.updated_at || '').slice(0, 10)])],
    enquiries: [HEADERS.enquiries, ...enquiries.map((e) => [
      e.pk, e.fields.created_at || '', e.fields.name, e.fields.email,
      e.fields.phone || '', e.fields.package || '', e.fields.travel_date || '',
      e.fields.num_travelers ?? 1, e.fields.message || '', e.fields.status || 'New'])],
  }
  return rows
}

// ---- Run ----
const dump = JSON.parse(readFileSync(new URL('./export.json', import.meta.url)))
const rows = build(dump)

if (DRY) {
  for (const [tab, data] of Object.entries(rows)) {
    console.log(`\n[${tab}] ${data.length - 1} rows`)
    console.log('  headers:', data[0].join(', '))
    if (data[1]) console.log('  sample :', JSON.stringify(data[1]))
  }
  console.log('\n(dry run — nothing written to Google)')
  process.exit(0)
}

const tok = await token()
await ensureTabs(tok, Object.keys(rows))
for (const [tab, data] of Object.entries(rows)) await writeTab(tok, tab, data)
console.log('\nMigration complete. Remember to re-upload media and fill cover_url/gallery_urls.')
