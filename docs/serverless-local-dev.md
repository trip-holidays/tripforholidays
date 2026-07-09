# Serverless Stack — Local Dev & Deploy (as built)

The Django app has been re-implemented as a serverless Cloudflare stack. Three
runnable pieces now live in the repo:

| Piece | Path | Dev port | Deploys to |
| --- | --- | --- | --- |
| API (backend replacement) | `workers/api` | 8787 | Cloudflare Worker (`api.domain.com`) |
| Public website | `apps/web` | 3000* | Cloudflare Pages (`domain.com`) |
| Admin portal | `apps/admin` | 3002* | Cloudflare Pages (`admin.domain.com`) |

\* Vite auto-picks the next free port if taken.

`workers/api` runs with **`DEV_MODE=true`**, using an in-memory data store
(`src/lib/dev-data.js`) that mirrors the Google Sheets schema — so the whole
stack runs locally with **no Google or S3 credentials**. Flip `DEV_MODE=false`
and add secrets to talk to real Google Sheets.

## Run it locally (3 terminals)

```bash
# 1) API worker
cd workers/api && npm install && npx wrangler dev --port 8787 --local

# 2) Public site  (proxies /api -> :8787)
cd apps/web && npm install && npm run dev

# 3) Admin portal (proxies /api -> :8787)
cd apps/admin && npm install && npm run dev
```

Admin login (JWT dev mode): **admin / admin12345** (see `workers/api/.dev.vars`).

## Going live (summary — full detail in cloudflare-serverless-architecture.md)

1. **Google Sheet:** create it; create a service account; share the sheet with
   the service-account email.
2. **Migrate data:**
   ```bash
   # from repo root, export current DB:
   venv/Scripts/python.exe manage.py dumpdata catalog enquiries --indent 2 > scripts/export.json
   cd scripts && npm install
   node migrate-to-sheets.mjs --dry            # preview
   GOOGLE_SHEET_ID=... GOOGLE_SERVICE_ACCOUNT_JSON="$(cat sa.json)" node migrate-to-sheets.mjs
   ```
3. **S3 bucket** (R2 recommended): create a public bucket + access keys.
4. **Deploy the Worker:**
   ```bash
   cd workers/api
   wrangler kv namespace create CONTENT_CACHE   # paste id into wrangler.toml
   # set DEV_MODE=false in wrangler.toml, then:
   wrangler secret put GOOGLE_SERVICE_ACCOUNT_JSON
   wrangler secret put GOOGLE_SHEET_ID
   wrangler secret put S3_ACCESS_KEY && wrangler secret put S3_SECRET_KEY
   wrangler secret put JWT_SECRET && wrangler secret put ADMIN_USERNAME && wrangler secret put ADMIN_PASSWORD
   # (fill S3_ENDPOINT/S3_BUCKET/S3_PUBLIC_BASE_URL vars in wrangler.toml)
   wrangler deploy
   ```
5. **Deploy the two Pages projects** (Git integration), each with build env
   `VITE_API_BASE_URL=https://api.domain.com`. For the admin project, optionally
   set `VITE_AUTH_MODE=access` and put the domain behind **Cloudflare Access**
   (then set `AUTH_MODE=access`, `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` on the Worker).

## What changed vs the Django app

- `apps/web` / `apps/admin` are copies of the original React pages with the API
  layer swapped to `fetch` against the Worker, and field renames to match the
  Sheets schema (`cover_image`→`cover_url`, `image`→`image_url`, gallery objects
  → `gallery_urls` string array, `country`→`country_id`/`country_slug`).
- Image uploads now go **browser → presigned S3 URL → store public URL in Sheets**
  (`apps/admin/src/api/uploads.js`), instead of Django `ImageField`.
- Auth: Worker-issued JWT (dev/simple) **or** Cloudflare Access (recommended).

The original `frontend/` + Django backend remain in the repo as the migration
source and can be removed once cutover is verified.
