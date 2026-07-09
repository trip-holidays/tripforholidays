import { api } from './client'

export const getEnquiries = () => api.get('/admin/enquiries')
export const updateEnquiry = (id, data) => api.put(`/admin/enquiries/${id}`, data)
export const deleteEnquiry = (id) => api.del(`/admin/enquiries/${id}`)
