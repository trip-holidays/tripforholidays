import { useEffect } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'

export default function PublicLayout() {
  const location = useLocation()
  const navigate = useNavigate()

  // When navigating to /#section, scroll to it after the page renders.
  useEffect(() => {
    if (location.hash) {
      const el = document.querySelector(location.hash)
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    } else {
      window.scrollTo(0, 0)
    }
  }, [location.pathname, location.hash])

  // Nav links to a home section: go home first if we're elsewhere.
  const goSection = (id) => (e) => {
    e.preventDefault()
    if (location.pathname === '/') {
      document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' })
    } else {
      navigate(`/${id}`)
    }
  }

  return (
    <div className="tfh">
      <nav className="tfh-nav">
        <Link to="/" className="tfh-logo">
          Trip<span>For</span>Holidays
        </Link>
        <ul>
          <li>
            <a onClick={goSection('#destinations')}>Destinations</a>
          </li>
          <li className="tfh-hide-mobile">
            <a onClick={goSection('#how')}>How It Works</a>
          </li>
          <li>
            <Link to="/packages">Packages</Link>
          </li>
          <li className="tfh-hide-mobile">
            <a onClick={goSection('#testimonials')}>Reviews</a>
          </li>
          <li>
            <Link to="/contact" className="tfh-nav-cta">
              Book Now
            </Link>
          </li>
        </ul>
      </nav>

      <Outlet />

      <footer className="tfh-footer">
        <div className="tfh-footer-grid">
          <div className="tfh-footer-brand">
            <Link to="/" className="tfh-logo">
              Trip<span>For</span>Holidays
            </Link>
            <p>
              Creating unforgettable holidays since 2009. Your journey, our
              passion — every single time.
            </p>
          </div>
          <div className="tfh-footer-col">
            <h4>Explore</h4>
            <ul>
              <li>
                <Link to="/destinations">All Destinations</Link>
              </li>
              <li>
                <Link to="/packages">Holiday Packages</Link>
              </li>
              <li>
                <Link to="/contact">Enquire</Link>
              </li>
            </ul>
          </div>
          <div className="tfh-footer-col">
            <h4>Company</h4>
            <ul>
              <li>
                <a onClick={goSection('#how')}>How It Works</a>
              </li>
              <li>
                <a onClick={goSection('#testimonials')}>Reviews</a>
              </li>
            </ul>
          </div>
          <div className="tfh-footer-col">
            <h4>Support</h4>
            <ul>
              <li>
                <Link to="/contact">Contact Us</Link>
              </li>
              <li>
                <a href={import.meta.env.VITE_ADMIN_URL || '#'}>Admin</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="tfh-footer-bottom">
          <span>© {new Date().getFullYear()} TripForHolidays.com — All rights reserved.</span>
          <div className="tfh-social-links">
            <a href="#" aria-label="Instagram">📷</a>
            <a href="#" aria-label="Facebook">📘</a>
            <a href="#" aria-label="YouTube">▶️</a>
            <a href="#" aria-label="Twitter">🐦</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
