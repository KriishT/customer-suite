import { z } from 'zod'
import { authed, body, HttpError } from '@/lib/http'
import { reply, retryMessage } from '@/lib/services/inbox'
import { conversationIn } from '@/lib/services/lookup'

export const POST = authed(async ({ req, session, params }) => {
  const conv = await conversationIn(session.workspace.id, params.id)
  const input = await body(req, z.object({ text: z.string().trim().max(5000).default(''), note: z.boolean().default(false), retry: z.string().optional() }))
  if (input.retry) return retryMessage(session.workspace, conv, input.retry)
  if (!input.text) throw new HttpError(400, 'Write a message first')
  const m = await reply(session.workspace, conv, { id: session.userId, name: session.member.full_name }, input.text, input.note)
  return { delivery: m.delivery }
})
