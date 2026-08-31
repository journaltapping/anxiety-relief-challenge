import { getStore } from '@netlify/blobs'
import defaultContent from '../../src/defaultContent.json' with { type: 'json' }

export default async () => {
  try {
    const store = getStore('challenge-content')
    const saved = await store.get('content', { type: 'json' })
    const content = saved || defaultContent
    return new Response(JSON.stringify(content), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    })
  } catch (error) {
    return new Response(JSON.stringify(defaultContent), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    })
  }
}
