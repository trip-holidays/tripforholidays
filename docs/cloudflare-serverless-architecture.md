# TripForHolidays — Serverless Cloudflare Architecture

Redesign of the existing **Django + React** app into a **fully serverless** system:
no Django, no database server, no VPS/Docker/K8s. Everything runs on Cloudflare,
with **Google Sheets as the CMS/source of truth** and **S3-compatible storage** for media.

> **Design principle:** the React code barely changes. We swap the *data layer*
> (Django REST → Cloudflare Workers) and split one React app into two Pages
> projects. Components, styling, and UX stay as-is.

---

## 1. Complete New Architecture

```
                          ┌─────────────────────────────┐
   Visitors  ──────────▶  │  Cloudflare Pages (web)      │   domain.com
                          │  React public site (static)  │
                          └───────────────┬──────────────┘
                                          │ fetch JSON
                                          ▼
   Admins  ───────────▶   ┌─────────────────────────────┐
   (behind Cloudflare     │  Cloudflare Pages (admin)    │   admin.domain.com
    Access)               │  React admin (static)        │
                          └───────────────┬──────────────┘
                                          │ fetch JSON (+auth)
                                          ▼
                          ┌─────────────────────────────┐
                          │  Cloudflare Worker  (API)    │   api.domain.com
                          │  - REST endpoints            │
                          │  - Google Sheets read/write  │
                          │  - S3 presign / upload       │
                          │  - Auth validation           │
                          │  - KV read-through cache      │
                          └───┬───────────────┬───────────┘
                              │               │
              ┌───────────────▼──┐     ┌──────▼─────────────┐
              │  Google Sheets    │     │  S3-compatible      │
              │  (source of truth)│     │  storage (media)    │
              │  1 spreadsheet,   │     │  R2 / B2 / Wasabi   │
              │  many tabs        │     │  public bucket      │
              └───────────────────┘     └────────────────────┘
                              ▲
                    ┌─────────┴─────────┐
                    │ Cloudflare KV     │  content cache
                    │ (CONTENT_CACHE)   │  (cuts Sheets calls)
                    └───────────────────┘
```

**Data flow, read (public):** React → Worker → KV (hit → return) / on miss → Sheets → store in KV → return. Images load directly from S3 public URLs.

**Data flow, write (admin):** React (admin) → Worker (auth check) → upload media to S3 (direct browser→S3 via presigned URL) → write rows to Sheets → purge KV → return success.

**Data flow, enquiry (public write):** React → Worker `POST /enquiries` (rate-limited, validated) → append row to Sheets. *(Note: the public site is not purely read-only — the enquiry form writes, so the Worker handles a controlled public write path.)*

---

## 2. Migration Strategy (Django → Workers)

| Django concept | Serverless replacement |
| --- | --- |
| DRF `ModelViewSet` (packages, countries) | Worker routes `GET/POST/PUT/DELETE /api/{collection}` |
| Models / SQLite tables | Google Sheets tabs (one per collection) |
| `ImageField` + `/media/` | S3 bucket + public URL stored in a Sheet cell |
| JWT auth (SimpleJWT) | **Cloudflare Access** (recommended) or Worker-signed JWT |
| DRF permissions (`IsAuthenticatedOrReadOnly`) | Worker: public GET open; writes require valid Access/JWT |
| `Enquiry.create` (open POST) | Worker `POST /enquiries` (validated, rate-limited) |
| drf-spectacular docs | Static OpenAPI file (optional) |
| Pagination/filtering | Done in the Worker over cached JSON arrays |

**React reuse:** the only files that change are `src/api/*.js` (base URL + auth
headers) and the split into two apps. Pages, components, Ant Design admin forms,
the custom landing design — **unchanged**.

---

## 3. Folder Structure (monorepo)

```
tripforholidays/                     # pnpm/npm workspaces monorepo
├── apps/
│   ├── web/                         # PUBLIC site → Cloudflare Pages (domain.com)
│   │   ├── src/
│   │   │   ├── pages/               # Home, Destinations, PackageDetail, Contact…
│   │   │   ├── components/
│   │   │   ├── api/                 # thin fetch client → Worker
│   │   │   └── main.jsx
│   │   ├── public/_redirects        # SPA fallback (/* /index.html 200)
│   │   └── vite.config.js
│   │
│   └── admin/                       # ADMIN portal → Cloudflare Pages (admin.domain.com)
│       ├── src/
│       │   ├── pages/               # Login(optional), Packages, PackageForm, Enquiries…
│       │   ├── api/                 # fetch client → Worker (+auth)
│       │   └── main.jsx
│       ├── public/_redirects
│       └── vite.config.js
│
├── packages/
│   ├── api-client/                  # shared fetch wrappers (reused by web + admin)
│   └── shared/                      # shared types, constants, sheet schema
│
├── workers/
│   └── api/                         # Cloudflare Worker (the "backend")
│       ├── src/
│       │   ├── index.js             # router
│       │   ├── routes/              # packages.js, countries.js, enquiries.js, uploads.js, content.js
│       │   ├── lib/
│       │   │   ├── sheets.js        # Google Sheets client (service-account JWT)
│       │   │   ├── s3.js            # SigV4 presign (aws4fetch)
│       │   │   ├── auth.js          # Cloudflare Access / JWT verify
│       │   │   ├── cache.js         # KV read-through + purge
│       │   │   └── validate.js      # request validation
│       │   └── schema.js            # collection → tab + columns mapping
│       └── wrangler.toml
│
├── scripts/
│   └── migrate-sqlite-to-sheets.mjs # one-time data export
└── docs/
    └── cloudflare-serverless-architecture.md   # this file
```

> You can keep it simpler as **two repos** (web, admin) + **one Worker repo** if you
> prefer independent deploys. The monorepo just shares the fetch client and schema.

---

## 4. Cloudflare Pages Deployment Strategy

Two Pages projects, one Worker, all on the same zone `domain.com`.

| Project | Build dir | Root | Domain | Build cmd |
| --- | --- | --- | --- | --- |
| `tfh-web` | `apps/web/dist` | `apps/web` | `domain.com`, `www` | `npm run build` |
| `tfh-admin` | `apps/admin/dist` | `apps/admin` | `admin.domain.com` | `npm run build` |
| `tfh-api` (Worker) | — | `workers/api` | `api.domain.com` (route) | `wrangler deploy` |

- **SPA routing:** each Pages project needs `public/_redirects` with
  `/*  /index.html  200` so deep links (`/packages/goa`) don't 404.
- **Env var per project:** `VITE_API_BASE_URL=https://api.domain.com` (build-time).
- **Admin protection:** put `admin.domain.com` behind **Cloudflare Access** (see §8) —
  the whole Pages project requires SSO before it even loads. Zero auth code in React.
- **Deploys:** Git integration — push to `main` → Cloudflare builds & deploys both
  Pages projects; `wrangler deploy` (or CI) ships the Worker.

---

## 5. Cloudflare Workers API Design

Single Worker, routed by path. Uses [Hono](https://hono.dev) (tiny router) or plain
`fetch`. CORS restricted to `domain.com` + `admin.domain.com`.

```js
// workers/api/src/index.js  (illustrative)
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { requireAdmin } from './lib/auth'
import { cachedJson, purge } from './lib/cache'
import * as sheets from './lib/sheets'
import { presignUpload } from './lib/s3'

const app = new Hono()
app.use('*', cors({ origin: [env.WEB_ORIGIN, env.ADMIN_ORIGIN] }))

// ---- PUBLIC READS (cached in KV) ----
app.get('/api/:collection', (c) =>
  cachedJson(c, `list:${c.req.param('collection')}`, () =>
    sheets.list(c.env, c.req.param('collection'), c.req.query())))

app.get('/api/:collection/:id', (c) =>
  cachedJson(c, `item:${c.req.param('collection')}:${c.req.param('id')}`, () =>
    sheets.get(c.env, c.req.param('collection'), c.req.param('id'))))

// ---- PUBLIC WRITE: enquiries only (validated + rate-limited) ----
app.post('/api/enquiries', validateEnquiry, (c) =>
  sheets.append(c.env, 'enquiries', c.req.valid))

// ---- ADMIN WRITES (auth required) ----
app.post('/api/:collection',   requireAdmin, writeHandler('append'))
app.put('/api/:collection/:id', requireAdmin, writeHandler('update'))
app.delete('/api/:collection/:id', requireAdmin, deleteHandler)

// ---- MEDIA: presigned S3 upload URL ----
app.post('/api/uploads/presign', requireAdmin, async (c) => {
  const { filename, contentType } = await c.req.json()
  return c.json(await presignUpload(c.env, filename, contentType))
})

export default app
```

`writeHandler` = validate → write to Sheets → `purge(collection)` KV keys → 200.

---

## 6. Google Sheets Schema & Organization

**One spreadsheet**, shared (read/write) with the service-account email. Each
**content type = one tab**. Row 1 = column headers (field names). Two tab shapes:

### A) Collection tabs (many rows) — e.g. `packages`, `countries`, `blogs`, `gallery`, `team`, `testimonials`, `enquiries`

`packages` tab:

| id | slug | title | country_id | state | price | duration_days | duration_nights | cover_url | gallery_urls | summary | description | highlights | inclusions | itinerary | is_featured | is_active | updated_at |
|----|------|-------|-----------|-------|-------|---------------|-----------------|-----------|--------------|---------|-------------|------------|------------|-----------|-------------|-----------|------------|
| 1 | golden-triangle | Golden Triangle | 1 | Rajasthan | 25000 | 5 | 4 | https://cdn…/a.jpg | https://…/b.jpg\|https://…/c.jpg | … | … | Taj\|Fort | Hotel\|Meals | [{"day":1,…}] | TRUE | TRUE | 2026-07-06 |

**Conventions**
- `id` — stable integer (or ULID). Never reuse.
- **Lists** (highlights, gallery_urls) → pipe-separated `a|b|c` **or** JSON string.
- **Nested** (itinerary) → JSON string in the cell (Worker `JSON.parse`s it).
- **Relations** → store the foreign `id` (e.g. `country_id`); Worker joins in memory.
- **Media** → only the **public S3 URL(s)**; never the file.
- `is_active=FALSE` rows are filtered out for public reads by the Worker.
- `updated_at` drives cache invalidation.

`countries` tab: `id | slug | name | image_url | description | order | is_active`
`states` tab: `id | country_id | name | is_active`
`enquiries` tab (append-only, admin-read): `id | created_at | name | email | phone | package_id | travel_date | num_travelers | message | status`

### B) Singleton / key-value tabs — e.g. `homepage`, `about`, `contact`, `seo`, `navigation`, `footer`

Two columns, `key | value` (value may be JSON):

| key | value |
|-----|-------|
| hero_title | Where will you wander next? |
| hero_subtitle | Handcrafted holidays… |
| stats | [{"num":"120+","label":"Destinations"}, …] |
| contact_email | hello@domain.com |
| footer_links | [{"label":"About","url":"/about"}, …] |

**Scalability rules:** one tab per type; never mix types; keep headers in row 1;
add columns freely (Worker reads by header name, not position); use a `_meta` tab
holding a `content_version` number the Worker bumps on every write (global cache key).

---

## 7. S3 Storage Integration (generic S3 API)

Provider-agnostic via **AWS Signature V4** (works with R2, B2, Wasabi, MinIO).
Browser uploads **directly** to S3 using a short-lived presigned URL the Worker
mints — the file never passes through the Worker (fast, cheap).

```js
// workers/api/src/lib/s3.js  (uses aws4fetch)
import { AwsClient } from 'aws4fetch'

export async function presignUpload(env, filename, contentType) {
  const key = `uploads/${crypto.randomUUID()}-${filename}`
  const aws = new AwsClient({
    accessKeyId: env.S3_ACCESS_KEY,
    secretAccessKey: env.S3_SECRET_KEY,
    service: 's3',
    region: env.S3_REGION || 'auto',
  })
  const url = `${env.S3_ENDPOINT}/${env.S3_BUCKET}/${key}`
  const signed = await aws.sign(url, {
    method: 'PUT',
    headers: { 'content-type': contentType },
    aws: { signQuery: true },          // presigned query URL
  })
  return {
    uploadUrl: signed.url,             // browser PUTs the file here
    publicUrl: `${env.S3_PUBLIC_BASE_URL}/${key}`,  // stored in Sheets
  }
}
```

Admin upload sequence: `presign` → browser `PUT` file to `uploadUrl` →
save `publicUrl` into the Sheet cell. Bucket is public-read (or fronted by a
Cloudflare-cached custom domain). **R2 is the natural pick** (zero egress fees,
same dashboard) but any S3 endpoint works by swapping env vars.

---

## 8. Authentication Architecture

**Recommended: Cloudflare Access (zero-trust) — no auth code to write.**

- Put `admin.domain.com` **and** the admin write routes on the Worker behind an
  Access application. Admins log in with Google/email OTP/SSO via Cloudflare's
  hosted page before the app loads.
- Access injects a signed JWT (`Cf-Access-Jwt-Assertion`) on every request.
- The Worker verifies it against Access public keys (`/cdn-cgi/access/certs`) and
  checks the audience (`AUD`) tag. If valid → allow writes.

```js
// workers/api/src/lib/auth.js  (Access JWT verify, illustrative)
import { jwtVerify, createRemoteJWKSet } from 'jose'
const JWKS = (env) => createRemoteJWKSet(new URL(`${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`))

export async function requireAdmin(c, next) {
  const token = c.req.header('Cf-Access-Jwt-Assertion')
  try {
    await jwtVerify(token, JWKS(c.env), { audience: c.env.ACCESS_AUD })
    return next()
  } catch { return c.json({ detail: 'Unauthorized' }, 401) }
}
```

**Alternative (no Access): Worker-issued JWT.** One admin credential in Worker
secrets; `POST /api/auth/login` checks it and returns a Worker-signed JWT (HS256
via Web Crypto); `requireAdmin` verifies the signature. Simpler billing, but you
maintain the login flow and password. *Prefer Access* — it's more secure and free
for up to 50 users.

**Public vs admin:** public reads and `POST /enquiries` need no auth; everything
else requires a valid admin token. Google + S3 credentials live only in Worker
secrets and are never sent to the browser.

---

## 9. Caching Strategy

Two layers, invalidated on write.

1. **KV read-through (primary).** `CONTENT_CACHE` namespace.
   - Read: Worker checks `KV.get(key)` → hit returns instantly (no Sheets call);
     miss → fetch Sheets → `KV.put(key, json, { expirationTtl: 300 })` → return.
   - This is what makes Sheets' rate limits a non-issue: thousands of visitors,
     ~1 Sheets read per key per 5 min.
2. **Edge cache (Cache API / headers).** Public GET responses get
   `Cache-Control: public, max-age=60, s-maxage=300` so Cloudflare's POP serves
   most requests without even waking the Worker.

**Invalidation (auto-refresh on change):** every admin write calls
`purge(collection)` → deletes that collection's KV keys **and** bumps
`_meta.content_version`. Response cache keys include the version, so a write
instantly serves fresh data globally. No manual cache clearing.

```
Read  :  request → edge cache → KV → Sheets (rare)
Write :  Sheets write → KV purge + version bump → next read repopulates
```

---

## 10. API Endpoint Specifications

Base: `https://api.domain.com`

| Method | Path | Auth | Purpose | Cache |
| --- | --- | --- | --- | --- |
| GET | `/api/packages` | public | list packages (`?country=&search=&featured=`) | KV+edge |
| GET | `/api/packages/:slug` | public | package detail (joins state, gallery) | KV+edge |
| GET | `/api/countries` | public | countries + nested states + counts | KV+edge |
| GET | `/api/content/:page` | public | singleton page (homepage/about/seo/footer/nav) | KV+edge |
| POST | `/api/enquiries` | public* | submit enquiry (validated, rate-limited) | none |
| POST | `/api/:collection` | admin | create record | purges |
| PUT | `/api/:collection/:id` | admin | update record | purges |
| DELETE | `/api/:collection/:id` | admin | delete/deactivate record | purges |
| GET | `/api/enquiries` | admin | list enquiries | none |
| POST | `/api/uploads/presign` | admin | get S3 presigned PUT + public URL | none |
| GET | `/api/health` | public | liveness | none |

\* public but protected by validation + a KV/Turnstile rate limit to stop spam.

Response shape stays close to today's DRF JSON so React changes are minimal, e.g.
`GET /api/packages` → `{ "results": [ {…} ] }`.

---

## 11. Environment Variables

**Worker secrets** (`wrangler secret put …` — never in the repo):

| Name | Purpose |
| --- | --- |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | service-account key (for Sheets JWT) |
| `GOOGLE_SHEET_ID` | the spreadsheet id |
| `S3_ENDPOINT` | e.g. `https://<acct>.r2.cloudflarestorage.com` |
| `S3_BUCKET` | bucket name |
| `S3_ACCESS_KEY` / `S3_SECRET_KEY` | S3 credentials |
| `S3_REGION` | `auto` (R2) or provider region |
| `S3_PUBLIC_BASE_URL` | public CDN base for stored files |
| `ACCESS_TEAM_DOMAIN` / `ACCESS_AUD` | Cloudflare Access verification (if used) |
| `JWT_SECRET` | only if using the custom-JWT auth alternative |
| `WEB_ORIGIN` / `ADMIN_ORIGIN` | CORS allow-list |

**Worker bindings** (`wrangler.toml`): `CONTENT_CACHE` (KV namespace).

**Pages build env** (both projects): `VITE_API_BASE_URL=https://api.domain.com`.

---

## 12. Step-by-Step Migration Plan

1. **Provision Google:** create the spreadsheet; create a Google Cloud
   service account; enable Sheets API; share the sheet with the service-account
   email (Editor).
2. **Design tabs** per §6; add headers.
3. **Export data:** run `scripts/migrate-sqlite-to-sheets.mjs` — reads the existing
   `db.sqlite3` (countries, states, packages, enquiries) and writes rows to the tabs.
   (Media: re-upload existing `media/` files to S3, put URLs in the sheet.)
4. **Build the Worker:** routes + sheets/s3/auth/cache libs; test locally with
   `wrangler dev`.
5. **Stand up S3:** create bucket (start with R2), set public read, add secrets.
6. **Split the React app:** move public pages → `apps/web`, admin pages →
   `apps/admin`. Delete the old `AuthContext` if using Access. Point both
   `src/api/*.js` at `VITE_API_BASE_URL`. Keep components/UX identical.
7. **Wire caching:** KV namespace + purge-on-write.
8. **Deploy:** `wrangler deploy` the Worker; create two Pages projects (Git);
   set custom domains `domain.com`, `admin.domain.com`, `api.domain.com`.
9. **Secure admin:** create a Cloudflare Access app on `admin.domain.com` + the
   Worker admin routes; add admin emails.
10. **Verify** end-to-end: public read, enquiry submit, admin create/edit/delete +
    upload, cache purge. Compare against the Django app.
11. **Cutover DNS**, then decommission Django/SQLite.

> **Reuse scorecard:** ~90% of React (all components, styling, forms, routing)
> is reused. Rewrites: the ~5 files in `src/api/`, the auth glue, and `wrangler`/
> Sheets/S3 libs (new). No component redesign.

---

## 13. Deployment Guide (commands)

```bash
# --- Worker ---
cd workers/api
npm i
wrangler kv namespace create CONTENT_CACHE        # add id to wrangler.toml
wrangler secret put GOOGLE_SERVICE_ACCOUNT_JSON   # …repeat for each secret
wrangler deploy                                    # → api.domain.com

# --- Public site ---
cd ../../apps/web
npm i && npm run build
#   (Cloudflare Pages: connect repo, root=apps/web, build=npm run build,
#    output=dist, env VITE_API_BASE_URL=https://api.domain.com)

# --- Admin portal ---
cd ../admin
npm run build
#   (Pages project root=apps/admin; then add Cloudflare Access on the domain)
```

DNS: `domain.com`/`www` → tfh-web, `admin` → tfh-admin, `api` → Worker route.
All proxied (orange cloud) so Cloudflare caching + Access apply.

---

## 14. Cost Estimation

For a small/medium brochure-catalog site, this is effectively **free**.

| Service | Free tier | Likely cost |
| --- | --- | --- |
| Cloudflare Pages (×2) | unlimited static requests, 500 builds/mo | **$0** |
| Cloudflare Workers | 100,000 req/day | **$0** (paid plan $5/mo if exceeded) |
| Workers KV | 100k reads/day, 1k writes/day, 1GB | **$0** |
| Cloudflare Access | up to 50 users | **$0** |
| Google Sheets API | free | **$0** |
| S3 storage — **R2** | 10 GB storage, 1M Class-A ops/mo, **$0 egress** | **$0** at small scale |
| Domain | — | ~$10/yr |

**Typical total: $0–5/month** vs a Django VPS/managed DB (~$15–50+/month).
Egress-heavy image traffic stays free on R2; other S3 providers may charge egress.

---

## 15. Future Scalability Recommendations

- **If Sheets limits bite** (lots of content or frequent writes): migrate the
  source of truth to **Cloudflare D1** (serverless SQLite) — same Workers, same
  API, but transactional and fast. Your data is already relational, so this is a
  clean lift. Keep a "sync to Sheets" export if editors love the spreadsheet UI,
  or add a light admin CMS.
- **Heavier media / video:** R2 + Cloudflare Images/Stream for on-the-fly resizing.
- **Search:** if catalog grows, add Cloudflare Vectorize or an external search;
  for now in-Worker filtering over cached JSON is enough.
- **Multi-editor safety:** Sheets has no locking — if several admins edit at once,
  move writes to D1 or add a Durable Object as a write serializer.
- **Previews / drafts:** add an `is_active`/`status` column workflow (already
  modeled) and a separate `?preview=1` cache bypass for admins.
- **Observability:** Workers Analytics + Logpush; add Sentry for the Workers.
- **i18n / multi-site:** one tab set per locale, or a `locale` column + Worker filter.

---

### Honest trade-offs (so there are no surprises)

- **Google Sheets is not a database.** No transactions, weak concurrency, ~10M-cell
  ceiling, and slower than SQL. Caching hides this from visitors, but admin writes
  are sequential and best done by one editor at a time. For your current content
  volume it's fine; D1 is the escape hatch.
- **Enquiries are a public write** — protect `POST /enquiries` with validation +
  Turnstile/rate-limit or it will get spammed.
- **Cold reads** (cache miss) cost one Sheets round-trip (~300–800ms); warm reads
  are sub-50ms globally. Keep TTLs sensible (60–300s).
- **Cloudflare Access** is the big simplifier — strongly prefer it over building
  your own admin login.
