import client from './client'

// ----- Countries -----
export const getCountries = (params) =>
  client.get('/catalog/countries/', { params }).then((r) => r.data)
export const getCountry = (slug) =>
  client.get(`/catalog/countries/${slug}/`).then((r) => r.data)
export const createCountry = (data) =>
  client.post('/catalog/countries/', data).then((r) => r.data)
export const updateCountry = (slug, data) =>
  client.patch(`/catalog/countries/${slug}/`, data).then((r) => r.data)
export const deleteCountry = (slug) =>
  client.delete(`/catalog/countries/${slug}/`)

// ----- States -----
export const getStates = (params) =>
  client.get('/catalog/states/', { params }).then((r) => r.data)
export const createState = (data) =>
  client.post('/catalog/states/', data).then((r) => r.data)
export const updateState = (id, data) =>
  client.patch(`/catalog/states/${id}/`, data).then((r) => r.data)
export const deleteState = (id) => client.delete(`/catalog/states/${id}/`)

// ----- Packages -----
export const getPackages = (params) =>
  client.get('/catalog/packages/', { params }).then((r) => r.data)
export const getPackage = (slug) =>
  client.get(`/catalog/packages/${slug}/`).then((r) => r.data)

// Packages are sent as multipart/form-data (cover image + JSON-stringified lists).
const toFormData = (data) => {
  const fd = new FormData()
  const jsonFields = ['highlights', 'inclusions', 'exclusions', 'itinerary']
  Object.entries(data).forEach(([key, value]) => {
    if (value === undefined || value === null) return
    if (key === 'cover_image') {
      // Only append if a new File was selected.
      if (value instanceof File) fd.append('cover_image', value)
      return
    }
    if (key === 'gallery_images') {
      value.forEach((file) => fd.append('gallery_images', file))
      return
    }
    if (jsonFields.includes(key)) {
      fd.append(key, JSON.stringify(value || []))
      return
    }
    fd.append(key, value)
  })
  return fd
}

export const createPackage = (data) =>
  client.post('/catalog/packages/', toFormData(data)).then((r) => r.data)
export const updatePackage = (slug, data) =>
  client.patch(`/catalog/packages/${slug}/`, toFormData(data)).then((r) => r.data)
export const deletePackage = (slug) =>
  client.delete(`/catalog/packages/${slug}/`)

// ----- Package gallery images -----
export const deletePackageImage = (id) =>
  client.delete(`/catalog/package-images/${id}/`)
