import { api } from './client'

// ----- Countries -----
export const getCountries = () => api.get('/admin/countries')
export const createCountry = (data) => api.post('/admin/countries', data)
export const updateCountry = (id, data) => api.put(`/admin/countries/${id}`, data)
export const deleteCountry = (id) => api.del(`/admin/countries/${id}`)

// ----- States -----
export const createState = (data) => api.post('/admin/states', data)
export const updateState = (id, data) => api.put(`/admin/states/${id}`, data)
export const deleteState = (id) => api.del(`/admin/states/${id}`)

// ----- Packages -----
export const getPackages = () => api.get('/admin/packages')
export const createPackage = (data) => api.post('/admin/packages', data)
export const updatePackage = (id, data) => api.put(`/admin/packages/${id}`, data)
export const deletePackage = (id) => api.del(`/admin/packages/${id}`)

// Fetch a single package for editing (from the admin list, so inactive ones work).
export const getPackage = async (idOrSlug) => {
  const { results } = await getPackages()
  return results.find(
    (p) => String(p.id) === String(idOrSlug) || p.slug === idOrSlug,
  )
}
