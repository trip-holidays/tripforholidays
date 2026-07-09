import { useMutation, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { message } from 'antd'
import { getCountries, getPackages } from '../../api/catalog'
import { createEnquiry } from '../../api/enquiries'
import { asRows, formatINR } from '../../utils/format'

const STEPS = [
  {
    icon: '🗺️',
    title: 'Pick a Destination',
    text: "Browse our curated collection of destinations or tell us your dream place — we'll match it perfectly.",
  },
  {
    icon: '📋',
    title: 'Choose Your Package',
    text: 'Select from budget, mid-range, or luxury packages. Customise stays, activities, and add-ons freely.',
  },
  {
    icon: '✅',
    title: 'Confirm & Enquire',
    text: 'Send us an enquiry and our travel experts will craft your itinerary and confirm every detail.',
  },
  {
    icon: '✈️',
    title: 'Travel & Enjoy',
    text: 'Receive your full itinerary, e-tickets, and 24/7 on-trip support. All you need to do is show up.',
  },
]

const TESTIMONIALS = [
  {
    text: '"Our Maldives honeymoon was beyond anything we imagined. Every detail was perfect — from the villa to the private dinner on the beach. TripForHolidays made magic happen."',
    img: 'https://i.pravatar.cc/100?img=48',
    name: 'Priya Sharma',
    loc: 'Hyderabad, India',
  },
  {
    text: '"Booked a family trip to Switzerland and it was flawless. The kids loved the snow activities and we loved how stress-free the whole experience was. Highly recommend!"',
    img: 'https://i.pravatar.cc/100?img=12',
    name: 'Rajesh Kumar',
    loc: 'Bangalore, India',
  },
  {
    text: '"Solo trip to Bali, fully arranged by TripForHolidays. I had a personal itinerary, driver, and 24/7 support. Never felt alone, never felt lost. Absolutely brilliant service."',
    img: 'https://i.pravatar.cc/100?img=32',
    name: 'Ananya Reddy',
    loc: 'Chennai, India',
  },
]

function useReveal() {
  const ref = useRef(null)
  useEffect(() => {
    const els = ref.current?.querySelectorAll('.tfh-reveal') || []
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('tfh-visible')
            obs.unobserve(e.target)
          }
        })
      },
      { threshold: 0.1 },
    )
    els.forEach((el) => obs.observe(el))
    return () => obs.disconnect()
  })
  return ref
}

export default function Home() {
  const navigate = useNavigate()
  const rootRef = useReveal()
  const [search, setSearch] = useState('')
  const [email, setEmail] = useState('')

  const { data: countries } = useQuery({
    queryKey: ['countries'],
    queryFn: () => getCountries(),
  })
  const { data: featured } = useQuery({
    queryKey: ['packages', { featured: true }],
    queryFn: () => getPackages({ is_featured: true }),
  })

  const subscribe = useMutation({
    mutationFn: () =>
      createEnquiry({
        name: 'Newsletter subscriber',
        email,
        message: 'Newsletter subscription request',
      }),
    onSuccess: () => {
      message.success('Subscribed! We will keep you posted.')
      setEmail('')
    },
    onError: () => message.error('Please enter a valid email'),
  })

  const countryRows = asRows(countries).slice(0, 6)
  let featuredRows = asRows(featured)
  // Fall back to any packages if none are flagged featured yet.
  const { data: anyPackages } = useQuery({
    queryKey: ['packages', 'home-fallback'],
    queryFn: () => getPackages(),
    enabled: featuredRows.length === 0,
  })
  if (featuredRows.length === 0) featuredRows = asRows(anyPackages)
  featuredRows = featuredRows.slice(0, 6)

  const runSearch = () => {
    navigate(`/packages${search ? `?search=${encodeURIComponent(search)}` : ''}`)
  }

  return (
    <div ref={rootRef}>
      {/* HERO */}
      <section className="tfh-hero">
        <div className="tfh-hero-bg" />
        <div className="tfh-orbs">
          <div className="tfh-orb tfh-o1" />
          <div className="tfh-orb tfh-o2" />
          <div className="tfh-orb tfh-o3" />
          <div className="tfh-orb tfh-o4" />
        </div>
        <div className="tfh-hero-content">
          <span className="tfh-hero-eyebrow">✨ Your world, beautifully explored</span>
          <h1>
            Where will you
            <br />
            <em>wander next?</em>
          </h1>
          <p>
            Handcrafted holidays to the world's most extraordinary places — from
            serene beaches to mountain escapes and vibrant cultural journeys.
          </p>
          <div className="tfh-hero-btns">
            <a
              className="tfh-btn-primary"
              onClick={() =>
                document
                  .querySelector('#destinations')
                  ?.scrollIntoView({ behavior: 'smooth' })
              }
            >
              🌍 Explore Destinations
            </a>
            <a className="tfh-btn-outline" onClick={() => navigate('/packages')}>
              View Packages
            </a>
          </div>
        </div>
        <div className="tfh-scroll-hint">
          <span>Scroll</span>
          <div className="tfh-scroll-line" />
        </div>
      </section>

      {/* STATS */}
      <div className="tfh-stats-bar">
        <div className="tfh-stat">
          <div className="tfh-stat-num">120+</div>
          <div className="tfh-stat-label">Destinations</div>
        </div>
        <div className="tfh-stat">
          <div className="tfh-stat-num">50K+</div>
          <div className="tfh-stat-label">Happy Travellers</div>
        </div>
        <div className="tfh-stat">
          <div className="tfh-stat-num">15</div>
          <div className="tfh-stat-label">Years of Expertise</div>
        </div>
        <div className="tfh-stat">
          <div className="tfh-stat-num">4.9★</div>
          <div className="tfh-stat-label">Average Rating</div>
        </div>
      </div>

      {/* SEARCH */}
      <div className="tfh-search-section">
        <h2>Find your perfect holiday</h2>
        <div className="tfh-search-bar">
          <input
            type="text"
            placeholder="🔍 Where do you want to go?"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && runSearch()}
          />
          <select>
            <option>Any duration</option>
            <option>3–5 days</option>
            <option>1 week</option>
            <option>2 weeks</option>
          </select>
          <select>
            <option>Any budget</option>
            <option>Budget</option>
            <option>Mid-range</option>
            <option>Luxury</option>
          </select>
          <button onClick={runSearch}>Search Trips ✈️</button>
        </div>
      </div>

      {/* DESTINATIONS */}
      <section id="destinations" className="tfh-section tfh-destinations">
        <div className="tfh-eyebrow">🗺 Top Picks</div>
        <h2 className="tfh-title">Destinations you'll love</h2>
        <p className="tfh-sub">
          A curated selection of breathtaking places our travellers can't stop
          talking about.
        </p>
        <div className="tfh-dest-grid tfh-reveal">
          {countryRows.map((c) => (
            <a
              key={c.id}
              className="tfh-dest-card"
              onClick={() => navigate(`/destinations/${c.slug}`)}
            >
              {c.image ? (
                <img src={c.image} alt={c.name} loading="lazy" />
              ) : (
                <div className="tfh-dest-fallback">🌍</div>
              )}
              <div className="tfh-dest-overlay">
                <span className="tfh-dest-tag">
                  {c.states?.[0]?.name || 'Explore'}
                </span>
                <div className="tfh-dest-name">{c.name}</div>
                <div className="tfh-dest-meta">
                  <span className="tfh-dest-country">
                    {c.states?.length || 0} regions
                  </span>
                  <span className="tfh-dest-price">
                    {c.package_count} {c.package_count === 1 ? 'trip' : 'trips'}
                  </span>
                </div>
              </div>
            </a>
          ))}
          {countryRows.length === 0 && (
            <p style={{ color: '#6b5b8a' }}>
              No destinations yet — add some from the admin dashboard.
            </p>
          )}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="tfh-section tfh-how">
        <div className="tfh-eyebrow">Simple Process</div>
        <h2 className="tfh-title">Plan your trip in 4 steps</h2>
        <p className="tfh-sub">
          From dreaming to boarding, we make every step effortless.
        </p>
        <div className="tfh-steps tfh-reveal">
          {STEPS.map((s) => (
            <div className="tfh-step" key={s.title}>
              <div className="tfh-step-icon">{s.icon}</div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PACKAGES */}
      <section id="packages" className="tfh-section tfh-packages">
        <div className="tfh-eyebrow">🎒 Holiday Packages</div>
        <h2 className="tfh-title">Ready-to-book getaways</h2>
        <p className="tfh-sub">
          Curated packages with stays and experiences — send an enquiry and
          we'll handle the rest.
        </p>
        <div className="tfh-packages-grid tfh-reveal">
          {featuredRows.map((p) => (
            <a
              key={p.id}
              className="tfh-pkg-card"
              onClick={() => navigate(`/packages/${p.slug}`)}
            >
              <div className="tfh-pkg-img">
                {p.cover_image ? (
                  <img src={p.cover_image} alt={p.title} loading="lazy" />
                ) : (
                  <div className="tfh-pkg-img-fallback">🏝</div>
                )}
                {p.is_featured && <span className="tfh-pkg-badge">⭐ Featured</span>}
              </div>
              <div className="tfh-pkg-body">
                <div className="tfh-pkg-title">{p.title}</div>
                <div className="tfh-pkg-meta">
                  <span>
                    🌙 {p.duration_days}D / {p.duration_nights}N
                  </span>
                  <span>📍 {p.country_name}</span>
                </div>
                <p className="tfh-pkg-desc">
                  {p.summary || 'A handcrafted holiday experience awaits.'}
                </p>
                <div className="tfh-pkg-footer">
                  <div className="tfh-pkg-price">
                    {formatINR(p.price)}
                    <small>per person</small>
                  </div>
                  <button className="tfh-btn-book">View Trip</button>
                </div>
              </div>
            </a>
          ))}
          {featuredRows.length === 0 && (
            <p style={{ color: '#6b5b8a' }}>
              No packages yet — add some from the admin dashboard.
            </p>
          )}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section id="testimonials" className="tfh-section tfh-testimonials">
        <div className="tfh-eyebrow">💬 Traveller Stories</div>
        <h2 className="tfh-title">What our guests say</h2>
        <p className="tfh-sub">
          Real words from real travellers who chose TripForHolidays.
        </p>
        <div className="tfh-testimonials-grid tfh-reveal">
          {TESTIMONIALS.map((t) => (
            <div className="tfh-testi-card" key={t.name}>
              <div className="tfh-stars">★★★★★</div>
              <p className="tfh-testi-text">{t.text}</p>
              <div className="tfh-testi-author">
                <img className="tfh-testi-avatar" src={t.img} alt={t.name} />
                <div>
                  <div className="tfh-testi-name">{t.name}</div>
                  <div className="tfh-testi-loc">{t.loc}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* NEWSLETTER */}
      <div className="tfh-newsletter">
        <h2>Get inspired. Travel more. 🌏</h2>
        <p>
          Join 80,000+ travellers receiving exclusive deals, destination guides,
          and early-bird offers.
        </p>
        <div className="tfh-nl-form">
          <input
            type="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button onClick={() => email && subscribe.mutate()}>Subscribe 🚀</button>
        </div>
      </div>
    </div>
  )
}
