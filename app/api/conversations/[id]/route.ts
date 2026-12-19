import { z } from 'zod'
import { authed, body, HttpError } from '@/lib/http'
import { thread } from '@/lib/services/inbox'
import { notify } from '@/lib/services/log'
import { conversationIn } from '@/lib/services/lookup'
import { db, now, one } from '@/lib/store'

export const GET = authed(async ({ session, params }) => {
  const workspace_id = session.workspace.id
  const conversation = await conversationIn(workspace_id, params.id)
  const [messages, contact, history] = await Promise.all([
    thread(workspace_id, conversation.id),
    one('contacts', { id: conversation.contact_id, workspace_id }),
    db().list('conversations', { workspace_id, contact_id: conversation.contact_id }),
  ])
  const { visitor_token: _secret, ...safe } = conversation
  return {
    conversation: safe, contact, messages: messages.map(({ raw: _raw, ...m }) => m),
    history: history.filter((h) => h.id !== conversation.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 4)
      .map((h) => ({ id: h.id, title: h.subject ?? h.tags[0] ?? h.channel, status: h.status, created_at: h.created_at })),
  }
})

export const PATCH = authed(async ({ req, session, params }) => {
  const workspace_id = session.workspace.id
  const conv = await conversationIn(workspace_id, params.id)
  const input = await body(req, z.object({
    status: z.enum(['open', 'pending', 'resolved']).optional(),
    assigned_to: z.string().nullable().optional(),
    tags: z.array(z.string().trim().min(1).max(30)).max(10).optional(),
  }))
  if (input.assigned_to && !(await one('users', { workspace_id, user_id: input.assigned_to })))
    throw new HttpError(400, 'That person is not in this workspace')
  await db().update('conversations', { id: conv.id, workspace_id }, {
    ...input,
    ...(input.status === 'resolved' ? { resolved_at: now(), waiting_since: null, needs_human: null } : input.status ? { resolved_at: null } : {}),
  })
  if (input.assigned_to && input.assigned_to !== session.userId && input.assigned_to !== conv.assigned_to)
    await notify(workspace_id, `${session.member.full_name} assigned you a conversation`, `/inbox?c=${conv.id}`, input.assigned_to)
  for (const name of input.tags ?? [])
    if (!(await one('tags', { workspace_id, name }))) await db().insert('tags', [{ id: crypto.randomUUID(), workspace_id, name }])
})
