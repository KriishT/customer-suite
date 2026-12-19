import { z } from 'zod'
import { authed, body, HttpError } from '@/lib/http'
import { audience, retryBroadcast, sendBroadcast } from '@/lib/services/broadcast'
import { sendEmail } from '@/lib/services/send'
import { db, one } from '@/lib/store'

export const GET = authed(async ({ req, session }) => {
  const workspace_id = session.workspace.id
  const tags = new URL(req.url).searchParams.getAll('tag')
  const [a, broadcasts, recipients] = await Promise.all([
    audience(workspace_id, tags), db().list('broadcasts', { workspace_id }), db().list('broadcast_recipients', { workspace_id }),
  ])
  return {
    audience: { count: a.people.length, excluded: a.excluded, cost: a.cost, batches: a.batches },
    broadcasts: broadcasts.sort((x, y) => y.created_at.localeCompare(x.created_at)).map((b) => {
      const mine = recipients.filter((r) => r.broadcast_id === b.id)
      const delivered = mine.filter((r) => r.status === 'sent').length
      return { id: b.id, subject: b.subject, status: b.status, created_at: b.created_at, total: mine.length, delivered, opened: mine.filter((r) => r.opened_at).length, failed: mine.filter((r) => r.status === 'failed').length }
    }),
  }
})

export const POST = authed(async ({ req, session }) => {
  const input = await body(req, z.object({
    action: z.enum(['send', 'test', 'retry']),
    subject: z.string().trim().max(200).default(''),
    body: z.string().trim().max(20000).default(''),
    tags: z.array(z.string()).default([]),
    id: z.string().optional(),
    expected: z.number().optional(),
  }))
  const ws = session.workspace
  if (input.action === 'retry') {
    const b = await one('broadcasts', { id: input.id ?? '', workspace_id: ws.id })
    if (!b) throw new HttpError(404, 'Broadcast not found')
    await retryBroadcast(ws, b)
    return
  }
  if (!input.subject || !input.body) throw new HttpError(400, 'Add a subject and a message')
  if (input.action === 'test') {
    const r = await sendEmail(ws, session.member.email, `[Test] ${input.subject}`, input.body)
    if (r.delivery === 'failed') throw new HttpError(502, `Test failed: ${r.error}`)
    return { delivery: r.delivery }
  }
  const { people } = await audience(ws.id, input.tags)
  if (!people.length) throw new HttpError(400, 'Nobody matches those tags')
  // The confirmation showed a number; don't send if it has changed since
  if (input.expected !== people.length) throw new HttpError(409, 'The audience changed. Review and confirm again.')
  return sendBroadcast(ws, session.userId, input)
}, 'admin')
