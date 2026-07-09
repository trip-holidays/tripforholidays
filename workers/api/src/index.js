import { Hono } from 'hono'
import { cors } from 'hono/cors'
import * as db from './lib/sheets.js'
import { HttpError } from './lib/sheets.js'
import { cached, purgeAll } from './lib/cache.js'
import { login, requireAdmin } from './lib/auth.js'
import { presignUpload } from './lib/s3.js'
import { validateEnquiry, cleanPackage, requireFields } from './lib/validate.js'
import { CONTENT_PAGES } from './schema.js'

const app = new Hono()

/* ------------------------- CORS ------------------------- */
// WEB_ORIGIN / ADMIN_ORIGIN may each be a comma-separated list of allowed origins.
app.use('*', (c, next) =>
  cors({
    origin: [c.env.WEB_ORIGIN, c.env.ADMIN_ORIGIN]
      .filter(Boolean)
      .flatMap((o) => o.split(',').map((s) => s.trim()))
      .filter(Boolean),
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'Cf-Access-Jwt-Assertion'],
  })(c, next),
)

/* ------------------------- helpers ------------------------- */
const slugify = (s) =>
  String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

async function uniqueSlug(env, base) {
  const existing = new Set((await db.list(env, 'packages')).map((p) => p.slug))
  let slug = base || 'package'
  let n = 2
  while (existing.has(slug)) slug = `${base}-${n++}`
  return slug
}

function enrichPackage(pkg, countries) {
  const country = countries.find((c) => String(c.id) === String(pkg.country_id))
  return {
    ...pkg,
    country_name: country ? country.name : '',
    country_slug: country ? country.slug : '',
    state_name: pkg.state || '',
  }
}

const jsonError = (c, err) => {
  const status = err instanceof HttpError ? err.status : 500
  if (status === 500) console.error(err)
  return c.json({ detail: err.message || 'Server error' }, status)
}

/* =======================================================================
   PUBLIC (cached, read-only)  +  public enquiry create
   ======================================================================= */

app.get('/api/health', (c) => c.json({ status: 'ok', mode: c.env.DEV_MODE === 'true' ? 'dev' : 'live' }))
// Root: identify this as the API (so a misrouted hit is obvious, not a blank 404).
app.get('/', (c) => c.json({ service: 'tripforholidays-api', docs: '/api/health' }))

// Packages list with filtering (?country=&state=&featured=&search=)
app.get('/api/packages', async (c) => {
  try {
    const q = c.req.query()
    const { data, cache } = await cached(c.env, 'packages:public', async () => {
      const [pkgs, countries] = await Promise.all([
        db.list(c.env, 'packages'),
        db.list(c.env, 'countries'),
      ])
      return pkgs.filter((p) => p.is_active).map((p) => enrichPackage(p, countries))
    })
    let rows = data
    if (q.country) rows = rows.filter((p) => String(p.country_id) === String(q.country))
    if (q.state) rows = rows.filter((p) => (p.state || '') === q.state)
    if (q.featured === 'true') rows = rows.filter((p) => p.is_featured)
    if (q.search) {
      const s = q.search.toLowerCase()
      rows = rows.filter(
        (p) =>
          p.title.toLowerCase().includes(s) ||
          (p.summary || '').toLowerCase().includes(s) ||
          (p.country_name || '').toLowerCase().includes(s),
      )
    }
    c.header('X-Cache', cache)
    return c.json({ count: rows.length, results: rows })
  } catch (err) {
    return jsonError(c, err)
  }
})

app.get('/api/packages/:slug', async (c) => {
  try {
    const slug = c.req.param('slug')
    const { data } = await cached(c.env, `package:${slug}`, async () => {
      const pkg = await db.get(c.env, 'packages', slug)
      const countries = await db.list(c.env, 'countries')
      return enrichPackage(pkg, countries)
    })
    if (!data.is_active) throw new HttpError(404, 'Not found')
    return c.json(data)
  } catch (err) {
    return jsonError(c, err)
  }
})

// Countries with nested active states + active package counts.
app.get('/api/countries', async (c) => {
  try {
    const { data, cache } = await cached(c.env, 'countries:public', async () => {
      const [countries, states, pkgs] = await Promise.all([
        db.list(c.env, 'countries'),
        db.list(c.env, 'states'),
        db.list(c.env, 'packages'),
      ])
      return countries
        .filter((c2) => c2.is_active)
        .map((country) => ({
          ...country,
          states: states.filter((s) => String(s.country_id) === String(country.id) && s.is_active),
          package_count: pkgs.filter(
            (p) => String(p.country_id) === String(country.id) && p.is_active,
          ).length,
        }))
    })
    c.header('X-Cache', cache)
    return c.json({ count: data.length, results: data })
  } catch (err) {
    return jsonError(c, err)
  }
})

app.get('/api/countries/:slug', async (c) => {
  try {
    const { data } = await cached(c.env, `country:${c.req.param('slug')}`, async () => {
      const country = await db.get(c.env, 'countries', c.req.param('slug'))
      const states = await db.list(c.env, 'states')
      return {
        ...country,
        states: states.filter((s) => String(s.country_id) === String(country.id) && s.is_active),
      }
    })
    return c.json(data)
  } catch (err) {
    return jsonError(c, err)
  }
})

// Singleton page content (homepage, about, contact, seo, footer, navigation…)
app.get('/api/content/:page', async (c) => {
  try {
    const page = c.req.param('page')
    if (!CONTENT_PAGES.includes(page)) throw new HttpError(404, 'Unknown page')
    const { data, cache } = await cached(c.env, `content:${page}`, () =>
      db.getContent(c.env, page),
    )
    c.header('X-Cache', cache)
    return c.json(data)
  } catch (err) {
    return jsonError(c, err)
  }
})

// Public enquiry submission (validated).
app.post('/api/enquiries', async (c) => {
  try {
    const body = await c.req.json()
    const record = validateEnquiry(body)
    const saved = await db.append(c.env, 'enquiries', record)
    return c.json(saved, 201)
  } catch (err) {
    return jsonError(c, err)
  }
})

/* =======================================================================
   AUTH
   ======================================================================= */
app.post('/api/auth/login', async (c) => {
  try {
    if (c.env.AUTH_MODE === 'access') {
      return c.json({ detail: 'Login handled by Cloudflare Access' }, 400)
    }
    const { username, password } = await c.req.json()
    const result = await login(c.env, username, password)
    if (!result) return c.json({ detail: 'Invalid credentials' }, 401)
    return c.json(result)
  } catch (err) {
    return jsonError(c, err)
  }
})

/* =======================================================================
   ADMIN (auth required, uncached) — /api/admin/*
   ======================================================================= */
const admin = new Hono()
admin.use('*', requireAdmin())

// Full lists (including inactive) for the admin tables.
admin.get('/packages', async (c) => {
  const [pkgs, countries] = await Promise.all([
    db.list(c.env, 'packages'),
    db.list(c.env, 'countries'),
  ])
  const results = pkgs.map((p) => enrichPackage(p, countries))
  return c.json({ count: results.length, results })
})
admin.get('/countries', async (c) => {
  const [countries, states, pkgs] = await Promise.all([
    db.list(c.env, 'countries'),
    db.list(c.env, 'states'),
    db.list(c.env, 'packages'),
  ])
  const results = countries.map((country) => ({
    ...country,
    states: states.filter((s) => String(s.country_id) === String(country.id)),
    package_count: pkgs.filter((p) => String(p.country_id) === String(country.id)).length,
  }))
  return c.json({ count: results.length, results })
})
admin.get('/enquiries', async (c) => {
  const [enq, pkgs] = await Promise.all([
    db.list(c.env, 'enquiries'),
    db.list(c.env, 'packages'),
  ])
  const title = (id) => pkgs.find((p) => String(p.id) === String(id))?.title || ''
  const results = enq
    .map((e) => ({ ...e, package_title: title(e.package_id) }))
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
  return c.json({ count: results.length, results })
})

// ---- Packages CRUD ----
admin.post('/packages', async (c) => {
  try {
    const body = await c.req.json()
    requireFields(body, ['title', 'country_id', 'price'])
    const clean = cleanPackage(body)
    clean.slug = body.slug || (await uniqueSlug(c.env, slugify(body.title)))
    if (clean.is_active === undefined) clean.is_active = true
    const saved = await db.append(c.env, 'packages', clean)
    await purgeAll(c.env)
    return c.json(saved, 201)
  } catch (err) {
    return jsonError(c, err)
  }
})
admin.put('/packages/:id', async (c) => {
  try {
    const updated = await db.update(c.env, 'packages', c.req.param('id'), cleanPackage(await c.req.json()))
    await purgeAll(c.env)
    return c.json(updated)
  } catch (err) {
    return jsonError(c, err)
  }
})
admin.delete('/packages/:id', async (c) => {
  try {
    await db.remove(c.env, 'packages', c.req.param('id'))
    await purgeAll(c.env)
    return c.body(null, 204)
  } catch (err) {
    return jsonError(c, err)
  }
})

// ---- Countries & States CRUD (generic) ----
for (const coll of ['countries', 'states']) {
  admin.post(`/${coll}`, async (c) => {
    try {
      const body = await c.req.json()
      if (coll === 'countries' && !body.slug && body.name) body.slug = slugify(body.name)
      if (body.is_active === undefined) body.is_active = true
      const saved = await db.append(c.env, coll, body)
      await purgeAll(c.env)
      return c.json(saved, 201)
    } catch (err) {
      return jsonError(c, err)
    }
  })
  admin.put(`/${coll}/:id`, async (c) => {
    try {
      const updated = await db.update(c.env, coll, c.req.param('id'), await c.req.json())
      await purgeAll(c.env)
      return c.json(updated)
    } catch (err) {
      return jsonError(c, err)
    }
  })
  admin.delete(`/${coll}/:id`, async (c) => {
    try {
      await db.remove(c.env, coll, c.req.param('id'))
      await purgeAll(c.env)
      return c.body(null, 204)
    } catch (err) {
      return jsonError(c, err)
    }
  })
}

// ---- Enquiry status update / delete ----
admin.put('/enquiries/:id', async (c) => {
  try {
    const updated = await db.update(c.env, 'enquiries', c.req.param('id'), await c.req.json())
    return c.json(updated)
  } catch (err) {
    return jsonError(c, err)
  }
})
admin.delete('/enquiries/:id', async (c) => {
  try {
    await db.remove(c.env, 'enquiries', c.req.param('id'))
    return c.body(null, 204)
  } catch (err) {
    return jsonError(c, err)
  }
})

// ---- Content (singleton pages) upsert ----
admin.put('/content/:page', async (c) => {
  try {
    const page = c.req.param('page')
    if (!CONTENT_PAGES.includes(page)) throw new HttpError(404, 'Unknown page')
    const saved = await db.setContent(c.env, page, await c.req.json())
    await purgeAll(c.env)
    return c.json(saved)
  } catch (err) {
    return jsonError(c, err)
  }
})

// ---- Media: presigned S3 upload ----
admin.post('/uploads/presign', async (c) => {
  try {
    const { filename, contentType } = await c.req.json()
    requireFields({ filename }, ['filename'])
    return c.json(await presignUpload(c.env, filename, contentType))
  } catch (err) {
    return jsonError(c, err)
  }
})

app.route('/api/admin', admin)

app.notFound((c) => c.json({ detail: 'Not found' }, 404))

export default app
