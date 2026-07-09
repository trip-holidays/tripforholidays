/**
 * Single source of truth for how each collection maps to a Google Sheet tab.
 *
 * - `tab`      : the sheet tab name (row 1 = these column headers)
 * - `columns`  : ordered column headers written to the sheet
 * - `lists`    : columns stored pipe-separated ("a|b|c") <-> array
 * - `json`     : columns stored as a JSON string <-> object/array
 * - `numbers`  : columns coerced to Number on read
 * - `booleans` : columns stored as TRUE/FALSE <-> boolean
 * - `public`   : may be read without auth
 * - `publicCreate` : may be created without auth (e.g. enquiries)
 */
export const COLLECTIONS = {
  countries: {
    tab: 'countries',
    idField: 'id',
    slugField: 'slug',
    columns: ['id', 'slug', 'name', 'image_url', 'description', 'order', 'is_active'],
    numbers: ['id', 'order'],
    booleans: ['is_active'],
    public: true,
  },
  states: {
    tab: 'states',
    idField: 'id',
    columns: ['id', 'country_id', 'name', 'is_active'],
    numbers: ['id', 'country_id'],
    booleans: ['is_active'],
    public: true,
  },
  packages: {
    tab: 'packages',
    idField: 'id',
    slugField: 'slug',
    columns: [
      'id', 'slug', 'title', 'country_id', 'state', 'price',
      'duration_days', 'duration_nights', 'cover_url', 'gallery_urls',
      'summary', 'description', 'highlights', 'inclusions', 'exclusions',
      'itinerary', 'is_featured', 'is_active', 'updated_at',
    ],
    numbers: ['id', 'country_id', 'price', 'duration_days', 'duration_nights'],
    booleans: ['is_featured', 'is_active'],
    lists: ['gallery_urls', 'highlights', 'inclusions', 'exclusions'],
    json: ['itinerary'],
    public: true,
  },
  enquiries: {
    tab: 'enquiries',
    idField: 'id',
    columns: [
      'id', 'created_at', 'name', 'email', 'phone', 'package_id',
      'travel_date', 'num_travelers', 'message', 'status',
    ],
    numbers: ['id', 'package_id', 'num_travelers'],
    public: false, // listing is admin-only
    publicCreate: true, // but visitors may submit
  },
}

// Singleton "page" content lives in key/value tabs (homepage, about, seo, ...).
export const CONTENT_PAGES = [
  'homepage', 'about', 'services', 'contact', 'seo', 'navigation', 'footer',
]

export function getCollection(name) {
  return COLLECTIONS[name] || null
}
