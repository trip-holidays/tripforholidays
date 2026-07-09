import axios from 'axios'

// Uses bare axios (not the shared client) so these calls skip the auth interceptors.
const BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1'

export const login = (username, password) =>
  axios
    .post(`${BASE}/auth/login/`, { username, password })
    .then((r) => r.data)
