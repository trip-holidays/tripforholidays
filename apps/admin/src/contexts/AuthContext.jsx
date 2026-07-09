import { createContext, useContext, useState } from 'react'
import { login as apiLogin } from '../api/auth'

const AuthContext = createContext(null)

// In Cloudflare Access mode, Access gates the whole domain, so skip the login
// screen. Set VITE_AUTH_MODE=access on the admin Pages project to enable.
const ACCESS_MODE = import.meta.env.VITE_AUTH_MODE === 'access'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    if (ACCESS_MODE) return { username: 'admin' }
    const raw = localStorage.getItem('user')
    return raw ? JSON.parse(raw) : null
  })

  const login = async (username, password) => {
    const data = await apiLogin(username, password)
    localStorage.setItem('access_token', data.access_token)
    localStorage.setItem('user', JSON.stringify(data.user))
    setUser(data.user)
    return data.user
  }

  const logout = () => {
    localStorage.clear()
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{ user, login, logout, isAuthenticated: ACCESS_MODE || !!user, accessMode: ACCESS_MODE }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
