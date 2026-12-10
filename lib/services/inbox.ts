import 'server-only'
import { db, newId, now, one } from '../store'
import type { Channel, Contact, Conversation, Message, Workspace } from '../types'
import { answer } from './assistant'
import { logSync, logUsage, notify } from './log'
import { sendEmail, sendSms } from './send'

const msg = (conv: Conversation, sender: Message['sender'], body: string, extra: Partial<Message> = {}): Message => ({
  id: newId(), workspace_id: conv.workspace_id, conversation_id: conv.id, sender, author: null, body,
  delivery: sender === 'customer' ? 'received' : 'sent', raw: null, created_at: now(), ...extra,
})

export const thread = async (workspace_id: string, conversation_id: string) =>
  (await db().list('messages', { workspace_id, conversation_id })).sort((a, b) => a.created_at.localeCompare(b.created_at))

/** Reuse the contact's unresolved conversation on this channel, else start one. */
export async function openConversation(ws: Workspace, contact: Contact, channel: Channel, extra: Partial<Conversation> = {}) {
  const found = (await db().list('conversations', { workspace_id: ws.id, contact_id: contact.id, channel }))
    .filter((c) => c.status !== 'resolved')
    .sort((a, b) => b.last_message_at.localeCompare(a.last_message_at))[0]
  if (found) return found
  const conv: Conversation = {
    id: newId(), workspace_id: ws.id, contact_id: contact.id, channel, status: 'open', subject: null, tags: [], assigned_to: null,
    needs_human: null, waiting_since: null, first_reply_seconds: null, ai_replied: false, visitor_token: null, external_id: null,
    created_at: now(), last_message_at: now(), resolved_at: null, ...extra,
  }
  await db().insert('conversations', [conv])
  return conv
}

/** Every inbound message, from any channel, comes through here. */
export async function receive(ws: Workspace, conv: Conversation, contact: Contact, text: string, raw: string | null = null) {
  await db().insert('messages', [msg(conv, 'customer', text, { raw })])
  const patch: Partial<Conversation> = { last_message_at: now(), status: 'open', resolved_at: null, waiting_since: conv.waiting_since ?? now() }
  await db().update('conversations', { id: conv.id, workspace_id: ws.id }, patch)
  await db().update('contacts', { id: contact.id, workspace_id: ws.id }, { last_contact_at: now() })
  if (conv.channel === 'sms') await logUsage(ws.id, 'sms_received')
  if (conv.channel === 'chat') await logUsage(ws.id, 'chat_message')
  if (!conv.waiting_since) await notify(ws.id, `New ${conv.channel} message from ${contact.full_name}`, `/inbox?c=${conv.id}`, conv.assigned_to)
  return autoReply(ws, { ...conv, ...patch }, contact)
}

/** The assistant answers only when enabled for the channel and no person has taken over. */
async function autoReply(ws: Workspace, conv: Conversation, contact: Contact) {
  const config = await one('ai_configs', { workspace_id: ws.id })
  if (!config?.channels[conv.channel] || conv.needs_human) return null
  const history = await thread(ws.id, conv.id)
  if (history.some((m) => m.sender === 'agent')) return null

  const result = await answer(config, history)
  if (!result.reply) return null
  const delivery = await deliver(ws, conv, contact, result.reply)
  await db().insert('messages', [msg(conv, 'ai', result.reply, { author: 'Assistant', delivery })])
  await db().update('conversations', { id: conv.id, workspace_id: ws.id }, {
    ai_replied: true, last_message_at: now(), needs_human: result.handoff,
    // A handed-off customer is still waiting on a person
    waiting_since: result.handoff ? conv.waiting_since : null,
    first_reply_seconds: conv.first_reply_seconds ?? seconds(conv.created_at),
  })
  if (result.handoff) await notify(ws.id, `${contact.full_name} needs a person: ${result.handoff.toLowerCase()}`, `/inbox?c=${conv.id}`)
  return result
}

const seconds = (since: string) => Math.max(1, Math.round((Date.now() - Date.parse(since)) / 1000))

async function deliver(ws: Workspace, conv: Conversation, contact: Contact, text: string): Promise<Message['delivery']> {
  if (conv.channel === 'chat') return 'sent' // the widget polls for it
  if (conv.channel === 'email' && contact.email) {
    const r = await sendEmail(ws, contact.email, `Re: ${conv.subject ?? 'your message'}`, text)
    if (r.delivery !== 'failed') await logUsage(ws.id, 'email_sent')
    return r.delivery
  }
  if (conv.channel === 'sms' && contact.phone) {
    const r = await sendSms(ws, contact.phone, text)
    if (r.delivery !== 'failed') await logUsage(ws.id, 'sms_sent')
    return r.delivery
  }
  if (conv.channel === 'voice' && contact.phone) {
    // A voice conversation is answered by text message
    const r = await sendSms(ws, contact.phone, text)
    if (r.delivery !== 'failed') await logUsage(ws.id, 'sms_sent')
    return r.delivery
  }
  await logSync(ws.id, conv.channel, 'reply', false, 'Contact has no address for this channel')
  return 'failed'
}

export async function reply(ws: Workspace, conv: Conversation, author: { id: string; name: string }, text: string, note: boolean) {
  const contact = await one('contacts', { id: conv.contact_id, workspace_id: ws.id })
  if (!contact) throw new Error('Contact missing')
  if (note) {
    const m = msg(conv, 'note', text, { author: author.name })
    await db().insert('messages', [m])
    return m
  }
  const delivery = await deliver(ws, conv, contact, text)
  const m = msg(conv, 'agent', text, { author: author.name, delivery })
  await db().insert('messages', [m])
  if (delivery !== 'failed') {
    await db().update('conversations', { id: conv.id, workspace_id: ws.id }, {
      last_message_at: now(), waiting_since: null, needs_human: null, assigned_to: conv.assigned_to ?? author.id,
      first_reply_seconds: conv.first_reply_seconds ?? seconds(conv.created_at),
    })
  }
  return m
}

export async function retryMessage(ws: Workspace, conv: Conversation, messageId: string) {
  const m = await one('messages', { id: messageId, workspace_id: ws.id, conversation_id: conv.id })
  const contact = await one('contacts', { id: conv.contact_id, workspace_id: ws.id })
  if (!m || !contact || m.delivery !== 'failed') return
  const delivery = await deliver(ws, conv, contact, m.body)
  await db().update('messages', { id: m.id, workspace_id: ws.id }, { delivery })
  if (delivery !== 'failed') await db().update('conversations', { id: conv.id, workspace_id: ws.id }, { waiting_since: null })
}
