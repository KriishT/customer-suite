import { authed } from '@/lib/http'
import { toCsv } from '@/lib/services/contacts'
import { db } from '@/lib/store'

export const GET = authed(async ({ session }) => {
  const workspace_id = session.workspace.id
  const [conversations, messages] = await Promise.all([db().list('conversations', { workspace_id }), db().list('messages', { workspace_id })])
  const byId = new Map(conversations.map((c) => [c.id, c]))
  const csv = toCsv([
    ['conversation_id', 'channel', 'status', 'tags', 'sender', 'author', 'sent_at', 'message'],
    ...messages.sort((a, b) => a.conversation_id.localeCompare(b.conversation_id) || a.created_at.localeCompare(b.created_at)).map((m) => {
      const c = byId.get(m.conversation_id)
      return [m.conversation_id, c?.channel ?? '', c?.status ?? '', c?.tags.join('; ') ?? '', m.sender, m.author ?? '', m.created_at, m.body]
    }),
  ])
  return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="conversations.csv"' } })
}, 'admin')
