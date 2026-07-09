import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'

import PublicLayout from './layouts/PublicLayout'
import AdminLayout from './layouts/AdminLayout'

import Home from './pages/public/Home'
import Destinations from './pages/public/Destinations'
import CountryDetail from './pages/public/CountryDetail'
import Packages from './pages/public/Packages'
import PackageDetail from './pages/public/PackageDetail'
import Contact from './pages/public/Contact'

import Login from './pages/admin/Login'
import Dashboard from './pages/admin/Dashboard'
import AdminPackages from './pages/admin/AdminPackages'
import PackageForm from './pages/admin/PackageForm'
import AdminCountries from './pages/admin/AdminCountries'
import AdminEnquiries from './pages/admin/AdminEnquiries'

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? children : <Navigate to="/admin/login" replace />
}

export default function App() {
  return (
    <Routes>
      {/* Public site */}
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="destinations" element={<Destinations />} />
        <Route path="destinations/:countrySlug" element={<CountryDetail />} />
        <Route path="packages" element={<Packages />} />
        <Route path="packages/:slug" element={<PackageDetail />} />
        <Route path="contact" element={<Contact />} />
      </Route>

      {/* Admin login (unprotected) */}
      <Route path="/admin/login" element={<Login />} />

      {/* Admin dashboard (protected) */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="packages" element={<AdminPackages />} />
        <Route path="packages/new" element={<PackageForm />} />
        <Route path="packages/:slug/edit" element={<PackageForm />} />
        <Route path="countries" element={<AdminCountries />} />
        <Route path="enquiries" element={<AdminEnquiries />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
