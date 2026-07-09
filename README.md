# Trip For Holidays

A holiday-trip website with a public showcase site and a custom admin dashboard
to add / edit / remove trip packages dynamically.

- **Backend:** Django + Django REST Framework (JWT auth), SQLite in dev
- **Frontend:** React + Vite + Ant Design (admin) + a custom landing design (public)
- **Content model:** Country → State → Package (rich: gallery, itinerary,
  inclusions), plus visitor Enquiries. Prices in INR (₹).

## Running it

You need **two terminals** (backend + frontend).

### 1. Backend (port 8000)

```bash
cd tripforholidays
venv/Scripts/python.exe manage.py runserver 8000
```

First-time setup (already done, repeat only on a fresh clone):

```bash
py -3 -m venv venv
venv/Scripts/python.exe -m pip install -r requirements.txt
venv/Scripts/python.exe manage.py migrate
venv/Scripts/python.exe manage.py createsuperuser
venv/Scripts/python.exe manage.py shell < seed.py   # optional demo data
```

### 2. Frontend (port 3000)

```bash
cd frontend
npm install      # first time only
npm run dev
```

Then open **http://localhost:3000**.
(If port 3000 is already in use, Vite picks the next free port and prints it.)

## URLs

| What | URL |
| --- | --- |
| Public site | http://localhost:3000/ |
| Admin login | http://localhost:3000/admin/login |
| Django admin (fallback) | http://localhost:8000/admin/ |
| API root | http://localhost:8000/api/v1/ |
| API docs (Swagger) | http://localhost:8000/api/v1/docs/ |

Demo admin credentials (dev only): **admin / admin12345**

## How "dynamic" works

Log in at `/admin/login` → **Packages → New package**. Fill in the details,
upload a cover + gallery, add highlights and a day-by-day itinerary, then save.
The package appears immediately on the public site. Toggle **Active** to hide it,
or delete it to remove it — no code changes needed. Manage destinations under
**Countries & States**, and read visitor messages under **Enquiries**.

## Project layout

```
tripforholidays/
├── apps/
│   ├── core/            # health check + image upload endpoint
│   ├── catalog/         # Country, State, Package, PackageImage
│   ├── enquiries/       # Enquiry (public create, admin manage)
│   └── authentication/  # JWT login / refresh
├── tripforholidays/
│   └── settings/        # base.py / development.py / production.py
├── seed.py              # demo data
└── frontend/
    └── src/
        ├── api/         # axios client + endpoint wrappers
        ├── layouts/     # PublicLayout (custom design), AdminLayout (AntD)
        ├── pages/public # Home, Destinations, CountryDetail, Packages, PackageDetail, Contact
        └── pages/admin  # Login, Dashboard, AdminPackages, PackageForm, AdminCountries, AdminEnquiries
```
