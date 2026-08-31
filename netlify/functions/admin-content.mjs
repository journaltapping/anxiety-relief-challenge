import { getStore } from '@netlify/blobs'
import defaultContent from '../../src/defaultContent.json' with { type: 'json' }

const response = (status, data) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
})

export default async (request) => {
  const password = request.headers.get('x-admin-password')
  const expected = process.env.ADMIN_PASSWORD

  if (!expected) {
    return response(500, { error: 'ADMIN_PASSWORD has not been set in Netlify.' })
  }

  if (!password || password !== expected) {
    return response(401, { error: 'Incorrect admin password.' })
  }

  const store = getStore('challenge-content')

  if (request.method === 'GET') {
    const saved = await store.get('content', { type: 'json' })
    return response(200, saved || defaultContent)
  }

  if (request.method === 'POST') {
    try {
      const body = await request.json()
      if (!body || !Array.isArray(body.weeks)) {
        return response(400, { error: 'Invalid content format.' })
      }
      await store.setJSON('content', body)
      return response(200, { ok: true })
    } catch (error) {
      return response(400, { error: 'Could not save content.' })
    }
  }

  return response(405, { error: 'Method not allowed.' })
}
