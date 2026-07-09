import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import AdminLayout from './layouts/AdminLayout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import AdminPackages from './pages/AdminPackages'
import PackageForm from './pages/PackageForm'
import AdminCountries from './pages/AdminCountries'
import AdminEnquiries from './pages/AdminEnquiries'

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth()
  return isAuthenticated ? children : <Navigate to="/login" replace />
}

export default function App() {
  const { accessMode } = useAuth()
  return (
    <Routes>
      {!accessMode && <Route path="/login" element={<Login />} />}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="packages" element={<AdminPackages />} />
        <Route path="packages/new" element={<PackageForm />} />
        <Route path="packages/:id/edit" element={<PackageForm />} />
        <Route path="countries" element={<AdminCountries />} />
        <Route path="enquiries" element={<AdminEnquiries />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
