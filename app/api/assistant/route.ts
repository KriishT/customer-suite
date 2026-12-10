import { z } from 'zod'
import { authed, body, HttpError, limit } from '@/lib/http'
import { answer } from '@/lib/services/assistant'
import { db, one } from '@/lib/store'

const config = z.object({
  business: z.string().max(4000), policies: z.string().max(8000), tone: z.string().max(300), rules: z.string().max(4000),
  channels: z.object({ chat: z.boolean(), email: z.boolean(), sms: z.boolean(), voice: z.boolean() }),
  handoff: z.object({ asks_human: z.boolean(), money: z.boolean(), missed_promise: z.boolean() }),
})

export const GET = authed(({ session }) => one('ai_configs', { workspace_id: session.workspace.id }))

export const PUT = authed(async ({ req, session }) => {
  const input = await body(req, config)
  const workspace_id = session.workspace.id
  if (await one('ai_configs', { workspace_id })) await db().update('ai_configs', { workspace_id }, input)
  else await db().insert('ai_configs', [{ id: crypto.randomUUID(), workspace_id, ...input }])
}, 'admin')

/** Try a question against the unsaved settings. Nothing is sent to anyone. */
export const POST = authed(async ({ req, session }) => {
  limit(`test:${session.userId}`, 20)
  const input = await body(req, z.object({ question: z.string().trim().min(1, 'Type a question').max(1000), config }))
  if (!input.question) throw new HttpError(400, 'Type a question')
  return answer({ id: 'draft', workspace_id: session.workspace.id, ...input.config }, [{ sender: 'customer', body: input.question }])
}, 'admin')
