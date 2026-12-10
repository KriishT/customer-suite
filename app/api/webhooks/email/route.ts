import { z } from 'zod'
import { body, open } from '@/lib/http'
import { upsertContact } from '@/lib/services/contacts'
import { openConversation, receive } from '@/lib/services/inbox'
import { logSync } from '@/lib/services/log'
import { checkSecret, workspaceFor } from '@/lib/services/webhook'
import { one } from '@/lib/store'

/**
 * Inbound email. Point your provider's inbound-parse webhook (or a small relay) here
 * with JSON: { from, to, subject, text, messageId? } and the shared secret.
 */
export const POST = open(async ({ req }) => {
  checkSecret(req)
  const mail = await body(req, z.object({
    from: z.string().min(3), to: z.string().min(3), subject: z.string().default('(no subject)'),
    text: z.string().default(''), messageId: z.string().optional(),
  }))
  const address = (s: string) => (s.match(/<([^>]+)>/)?.[1] ?? s).trim().toLowerCase()
  const name = mail.from.match(/^\s*"?([^"<]+?)"?\s*</)?.[1]
  const from = z.email('Sender address is not valid').parse(address(mail.from))
  const ws = await workspaceFor({ support_email: address(mail.to) })
  if (mail.messageId && (await one('api_sync_logs', { workspace_id: ws.id, event: `email:${mail.messageId}` }))) return
  await logSync(ws.id, 'email', `email:${mail.messageId ?? 'test'}`, true)

  const { contact } = await upsertContact(ws.id, { email: from, full_name: name, source: 'email' })
  const conv = await openConversation(ws, contact, 'email', { subject: mail.subject.slice(0, 200) })
  // Drop the quoted history from replies; the untouched message is kept in `raw`
  const text = mail.text.split(/\n(?:On .+wrote:|>)/)[0].trim().slice(0, 5000) || mail.subject
  await receive(ws, conv, contact, text, JSON.stringify(mail).slice(0, 100000))
})
