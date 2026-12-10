import { authed } from '@/lib/http'
import { db } from '@/lib/store'

export const GET = authed(async ({ session }) => {
  const workspace_id = session.workspace.id
  const [conversations, contacts, messages] = await Promise.all([
    db().list('conversations', { workspace_id }), db().list('contacts', { workspace_id }), db().list('messages', { workspace_id }),
  ])
  const people = new Map(contacts.map((c) => [c.id, c]))
  const lastText = new Map<string, { body: string; at: string }>()
  for (const m of messages) {
    if (m.sender === 'note') continue
    const prev = lastText.get(m.conversation_id)
    if (!prev || m.created_at > prev.at) lastText.set(m.conversation_id, { body: m.body, at: m.created_at })
  }
  // Least time left to reply first (negative means overdue), then everything else by recency
  const left = (c: (typeof conversations)[number]) =>
    c.waiting_since && c.status !== 'resolved' ? session.workspace.reply_targets[c.channel] - (Date.now() - Date.parse(c.waiting_since)) / 60000 : Infinity
  return conversations
    .sort((a, b) => (left(a) === left(b) ? 0 : left(a) < left(b) ? -1 : 1) || b.last_message_at.localeCompare(a.last_message_at))
    .filter((c, i) => c.status !== 'resolved' || i < 200)
    .map((c) => ({
      id: c.id, channel: c.channel, status: c.status, tags: c.tags, assigned_to: c.assigned_to, waiting_since: c.waiting_since,
      needs_human: c.needs_human, last_message_at: c.last_message_at,
      name: people.get(c.contact_id)?.full_name ?? 'Unknown', email: people.get(c.contact_id)?.email ?? null,
      preview: lastText.get(c.id)?.body ?? '',
    }))
})
