import client from './client'

// Public: create an enquiry (no auth required).
export const createEnquiry = (data) =>
  client.post('/enquiries/', data).then((r) => r.data)

// Admin: list / update / delete.
export const getEnquiries = (params) =>
  client.get('/enquiries/', { params }).then((r) => r.data)
export const updateEnquiry = (id, data) =>
  client.patch(`/enquiries/${id}/`, data).then((r) => r.data)
export const deleteEnquiry = (id) => client.delete(`/enquiries/${id}/`)
