import { z } from 'zod'
import { authed, body, HttpError } from '@/lib/http'
import { openConversation, reply } from '@/lib/services/inbox'
import { db, one } from '@/lib/store'

/** Start (or continue) an email conversation with a contact. */
export const POST = authed(async ({ req, session }) => {
  const input = await body(req, z.object({ contactId: z.string(), subject: z.string().trim().min(1, 'Add a subject').max(200), text: z.string().trim().min(1, 'Write a message').max(5000) }))
  const ws = session.workspace
  const contact = await one('contacts', { id: input.contactId, workspace_id: ws.id })
  if (!contact?.email) throw new HttpError(404, 'That contact has no email address')
  const conv = await openConversation(ws, contact, 'email', { subject: input.subject })
  if (conv.subject !== input.subject) await db().update('conversations', { id: conv.id, workspace_id: ws.id }, { subject: input.subject })
  // We wrote first, so there is no reply time to measure
  const outbound = !(await one('messages', { conversation_id: conv.id, workspace_id: ws.id }))
  const m = await reply(ws, { ...conv, subject: input.subject }, { id: session.userId, name: session.member.full_name }, input.text, false)
  if (outbound) await db().update('conversations', { id: conv.id, workspace_id: ws.id }, { first_reply_seconds: null })
  return { delivery: m.delivery }
})
