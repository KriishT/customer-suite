import { open } from '@/lib/http'
import { db, now, one } from '@/lib/store'

const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64')

export const GET = open(async ({ params }) => {
  const r = await one('broadcast_recipients', { id: params.id }).catch(() => null)
  if (r && !r.opened_at) await db().update('broadcast_recipients', { id: r.id }, { opened_at: now() })
  return new Response(GIF, { headers: { 'content-type': 'image/gif', 'cache-control': 'no-store' } })
})
