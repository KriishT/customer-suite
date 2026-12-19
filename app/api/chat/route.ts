import { z } from 'zod'
import { body, HttpError, limit, open } from '@/lib/http'
import { mergeContacts, upsertContact } from '@/lib/services/contacts'
import { openConversation, receive, thread } from '@/lib/services/inbox'
import { db, newId, now, one } from '@/lib/store'
import type { Contact } from '@/lib/types'

/*
 * Public endpoints for the website widget. A visitor can only ever write as the
 * customer, only reads the conversation their secret token belongs to, and never
 * sees internal notes.
 */

async function byToken(token: string) {
  const conv = token.length >= 32 ? await one('conversations', { visitor_token: token }) : null
  if (!conv) throw new HttpError(404, 'This chat has ended')
  const ws = await one('workspaces', { id: conv.workspace_id })
  const contact = await one('contacts', { id: conv.contact_id, workspace_id: conv.workspace_id })
  if (!ws || !contact) throw new HttpError(404, 'This chat has ended')
  return { conv, ws, contact }
}

async function view(token: string) {
  const { conv, contact } = await byToken(token)
  const messages = await thread(conv.workspace_id, conv.id)
  return {
    token, hasEmail: !!contact.email, status: conv.status, needsHuman: !!conv.needs_human,
    messages: messages.filter((m) => m.sender !== 'note' && m.sender !== 'system')
      .map((m) => ({ id: m.id, mine: m.sender === 'customer', author: m.sender === 'customer' ? null : m.author?.split(' ')[0] ?? null, body: m.body })),
  }
}

export const GET = open(async ({ req }) => {
  const q = new URL(req.url).searchParams
  const token = req.headers.get('x-chat-token')
  if (token) return view(token)
  const ws = await one('workspaces', { id: q.get('workspace') ?? '' })
  if (!ws) throw new HttpError(404, 'Unknown workspace')
  return { name: ws.name, greeting: ws.greeting, target: ws.reply_targets.chat }
})

export const POST = open(async ({ req }) => {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local'
  limit(`chat:${ip}`, 30)
  const input = await body(req, z.object({
    workspace: z.string(), token: z.string().optional(),
    text: z.string().trim().max(2000).optional(), email: z.email('Enter a valid email').optional(),
  }))

  let token = input.token
  if (input.email) {
    if (!token) throw new HttpError(400, 'Send a message first')
    const { conv, contact } = await byToken(token)
    // An unverified address must not hand this visitor someone else's history,
    // so only the new conversation moves to the existing contact.
    const email = input.email.toLowerCase()
    const known = (await db().list('contacts', { workspace_id: conv.workspace_id, email }))[0]
    if (known) await mergeContacts(conv.workspace_id, contact.id, known.id)
    else await db().update('contacts', { id: contact.id, workspace_id: conv.workspace_id }, { email, full_name: contact.full_name === 'Website visitor' ? email : contact.full_name })
    return view(token)
  }
  if (!input.text) throw new HttpError(400, 'Write a message first')

  if (token) {
    const { conv, ws, contact } = await byToken(token)
    await receive(ws, conv, contact, input.text)
  } else {
    const ws = await one('workspaces', { id: input.workspace })
    if (!ws) throw new HttpError(404, 'Unknown workspace')
    limit(`chat-new:${ip}`, 10, 600000)
    const { contact } = await upsertContact(ws.id, { source: 'chat' }) as { contact: Contact }
    token = `${newId()}${newId()}`.replace(/-/g, '')
    const conv = await openConversation(ws, contact, 'chat', { visitor_token: token, created_at: now() })
    await receive(ws, conv, contact, input.text)
  }
  return view(token)
})
