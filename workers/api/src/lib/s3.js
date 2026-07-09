/**
 * S3-compatible presigned uploads (works with R2, Backblaze B2, Wasabi, MinIO).
 * The browser uploads the file directly to storage using a short-lived presigned
 * PUT URL, so the file never passes through the Worker. We return the public URL
 * to store in Google Sheets.
 */
import { AwsClient } from 'aws4fetch'

function client(env) {
  return new AwsClient({
    accessKeyId: env.S3_ACCESS_KEY,
    secretAccessKey: env.S3_SECRET_KEY,
    service: 's3',
    region: env.S3_REGION || 'auto',
  })
}

function safeName(filename) {
  return String(filename || 'file')
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(-80)
}

export async function presignUpload(env, filename, contentType) {
  if (!env.S3_ENDPOINT || !env.S3_BUCKET) {
    throw new Error('S3 is not configured (set S3_ENDPOINT, S3_BUCKET, keys).')
  }
  const key = `uploads/${crypto.randomUUID()}-${safeName(filename)}`
  const objectUrl = `${env.S3_ENDPOINT.replace(/\/$/, '')}/${env.S3_BUCKET}/${key}`

  // Presign a PUT valid for 10 minutes.
  const signed = await client(env).sign(
    `${objectUrl}?X-Amz-Expires=600`,
    {
      method: 'PUT',
      headers: { 'content-type': contentType || 'application/octet-stream' },
      aws: { signQuery: true },
    },
  )

  const publicBase = (env.S3_PUBLIC_BASE_URL || objectUrl).replace(/\/$/, '')
  const publicUrl = env.S3_PUBLIC_BASE_URL
    ? `${publicBase}/${key}`
    : objectUrl

  return {
    uploadUrl: signed.url,
    publicUrl,
    key,
    headers: { 'content-type': contentType || 'application/octet-stream' },
  }
}
