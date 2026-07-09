/**
 * In-memory seed used only when DEV_MODE=true, so the whole API can be run and
 * tested locally with `wrangler dev` and no Google credentials. Mutations persist
 * for the life of the worker isolate. Mirrors the Google Sheets schema exactly.
 */
export const DEV_DB = {
  countries: [
    { id: 1, slug: 'india', name: 'India', image_url: '', description: 'Incredible India — heritage forts, backwaters and beaches.', order: 1, is_active: true },
    { id: 2, slug: 'indonesia', name: 'Indonesia', image_url: '', description: 'Tropical islands, temples and rice terraces.', order: 2, is_active: true },
    { id: 3, slug: 'uae', name: 'UAE', image_url: '', description: 'Futuristic cities, desert safaris and luxury.', order: 3, is_active: true },
  ],
  states: [
    { id: 1, country_id: 1, name: 'Rajasthan', is_active: true },
    { id: 2, country_id: 1, name: 'Kerala', is_active: true },
    { id: 3, country_id: 1, name: 'Goa', is_active: true },
    { id: 4, country_id: 2, name: 'Bali', is_active: true },
    { id: 5, country_id: 3, name: 'Dubai', is_active: true },
  ],
  packages: [
    {
      id: 1, slug: 'golden-triangle-tour', title: 'Golden Triangle Tour',
      country_id: 1, state: 'Rajasthan', price: 25000, duration_days: 5, duration_nights: 4,
      cover_url: '', gallery_urls: [],
      summary: "Delhi, Agra and Jaipur — India's iconic heritage circuit.",
      description: 'Experience the Taj Mahal at sunrise, explore Amber Fort, and wander the pink city of Jaipur.',
      highlights: ['Taj Mahal at sunrise', 'Amber Fort', 'Local bazaars'],
      inclusions: ['4 nights hotel', 'Daily breakfast', 'Private car & guide'],
      exclusions: ['Airfare', 'Lunch & dinner'],
      itinerary: [
        { day: 1, title: 'Arrive Delhi', detail: 'City tour of Old & New Delhi.' },
        { day: 2, title: 'Delhi to Agra', detail: 'Visit the Taj Mahal & Agra Fort.' },
        { day: 3, title: 'Agra to Jaipur', detail: 'Fatehpur Sikri en route.' },
      ],
      is_featured: true, is_active: true, updated_at: '2026-07-06',
    },
    {
      id: 2, slug: 'kerala-backwaters-escape', title: 'Kerala Backwaters Escape',
      country_id: 1, state: 'Kerala', price: 18000, duration_days: 4, duration_nights: 3,
      cover_url: '', gallery_urls: [],
      summary: 'Houseboats, Ayurveda and serene backwaters.',
      description: 'Cruise the tranquil backwaters on a private houseboat and unwind with Ayurveda.',
      highlights: ['Overnight houseboat', 'Ayurvedic spa', 'Alleppey cruise'],
      inclusions: ['3 nights stay', 'All meals on houseboat'],
      exclusions: ['Airfare'],
      itinerary: [
        { day: 1, title: 'Arrive Kochi', detail: 'Fort Kochi walking tour.' },
        { day: 2, title: 'Alleppey', detail: 'Board houseboat, backwater cruise.' },
      ],
      is_featured: true, is_active: true, updated_at: '2026-07-06',
    },
    {
      id: 3, slug: 'bali-cultural-retreat', title: 'Bali Cultural Retreat',
      country_id: 2, state: 'Bali', price: 52000, duration_days: 6, duration_nights: 5,
      cover_url: '', gallery_urls: [],
      summary: 'Temples, rice terraces and world-class spas.',
      description: "Discover Bali's spiritual side with temple visits and Ubud's rice terraces.",
      highlights: ['Ubud rice terraces', 'Temple trails', 'Seminyak beach clubs'],
      inclusions: ['5 nights resort', 'Daily breakfast'],
      exclusions: ['International airfare', 'Visa fees'],
      itinerary: [{ day: 1, title: 'Arrive Denpasar', detail: 'Transfer to Seminyak.' }],
      is_featured: true, is_active: true, updated_at: '2026-07-06',
    },
  ],
  enquiries: [],
}

export const DEV_CONTENT = {
  homepage: {
    hero_eyebrow: '✨ Your world, beautifully explored',
    hero_title: 'Where will you wander next?',
    hero_subtitle:
      "Handcrafted holidays to the world's most extraordinary places — from serene beaches to mountain escapes.",
    stats: [
      { num: '120+', label: 'Destinations' },
      { num: '50K+', label: 'Happy Travellers' },
      { num: '15', label: 'Years of Expertise' },
      { num: '4.9★', label: 'Average Rating' },
    ],
  },
  contact: {
    email: 'hello@tripforholidays.com',
    phone: '+91 90000 00000',
    address: 'Bengaluru, India',
  },
  seo: {
    title: 'TripForHolidays — Discover Your Next Adventure',
    description: 'Handpicked holiday trip packages across the world.',
  },
  footer: {
    tagline: 'Creating unforgettable holidays since 2009.',
  },
  navigation: {
    items: [
      { label: 'Destinations', href: '/destinations' },
      { label: 'Packages', href: '/packages' },
      { label: 'Contact', href: '/contact' },
    ],
  },
}
