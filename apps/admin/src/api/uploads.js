import { api } from './client'

/**
 * Upload a File to S3 via a Worker-issued presigned URL and return its public URL.
 *   1. ask the Worker to presign a PUT
 *   2. PUT the file straight to S3 (bypasses the Worker)
 *   3. return the public URL to store in Google Sheets
 */
export async function uploadFile(file) {
  const { uploadUrl, publicUrl, headers } = await api.post('/admin/uploads/presign', {
    filename: file.name,
    contentType: file.type || 'application/octet-stream',
  })
  const put = await fetch(uploadUrl, { method: 'PUT', headers, body: file })
  if (!put.ok) throw new Error(`Upload failed (${put.status})`)
  return publicUrl
}
