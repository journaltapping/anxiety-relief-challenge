import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

const json = (status, data) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
})

const cleanName = (name='file') => name
  .normalize('NFKD')
  .replace(/[^a-zA-Z0-9._-]+/g, '-')
  .replace(/-+/g, '-')
  .replace(/^-|-$/g, '')
  .slice(-120) || 'file'

function client() {
  const endpoint = process.env.R2_ENDPOINT
  const accessKeyId = process.env.R2_ACCESS_KEY_ID
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY
  if (!endpoint || !accessKeyId || !secretAccessKey) return null
  return new S3Client({
    region: 'auto',
    endpoint,
    credentials: { accessKeyId, secretAccessKey }
  })
}

export default async (request) => {
  if (request.method !== 'POST') return json(405, { error: 'Method not allowed.' })
  const password = request.headers.get('x-admin-password')
  if (!process.env.ADMIN_PASSWORD) return json(500, { error: 'ADMIN_PASSWORD has not been set in Netlify.' })
  if (!password || password !== process.env.ADMIN_PASSWORD) return json(401, { error: 'Incorrect admin password.' })

  const s3 = client()
  const bucket = process.env.R2_BUCKET_NAME
  if (!s3 || !bucket) return json(500, { error: 'Cloudflare R2 is not fully configured in Netlify.' })

  let body
  try { body = await request.json() } catch { return json(400, { error: 'Invalid upload request.' }) }
  const fileName = cleanName(body.fileName)
  const contentType = String(body.contentType || 'application/octet-stream')
  const size = Number(body.size || 0)
  if (!fileName || !size) return json(400, { error: 'Choose a file first.' })

  const allowed = contentType.startsWith('audio/') || contentType.startsWith('video/') || contentType === 'application/octet-stream'
  if (!allowed) return json(400, { error: 'Only audio and video files can be uploaded here.' })
  const maxBytes = 1024 * 1024 * 1024 // 1 GB safeguard
  if (size > maxBytes) return json(400, { error: 'This file is over the 1 GB upload limit.' })

  const folder = body.kind === 'video' ? 'videos' : 'audio'
  const key = `challenge-media/${folder}/${Date.now()}-${Math.random().toString(36).slice(2,8)}-${fileName}`
  const command = new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType })
  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 15 * 60 })
  return json(200, {
    uploadUrl,
    mediaUrl: `/api/media?key=${encodeURIComponent(key)}`
  })
}
