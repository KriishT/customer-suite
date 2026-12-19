import { HttpError, open } from '@/lib/http'
import { db, one } from '@/lib/store'

export const POST = open(async ({ params }) => {
  const r = await one('broadcast_recipients', { id: params.id }).catch(() => null)
  if (!r) throw new HttpError(404, 'This link is no longer valid')
  await db().update('contacts', { id: r.contact_id, workspace_id: r.workspace_id }, { unsubscribed: true })
})
