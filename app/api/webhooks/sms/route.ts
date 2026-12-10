import { open } from '@/lib/http'
import { upsertContact } from '@/lib/services/contacts'
import { openConversation, receive } from '@/lib/services/inbox'
import { logSync } from '@/lib/services/log'
import { twilioForm, twiml, workspaceFor } from '@/lib/services/webhook'
import { one } from '@/lib/store'

export const POST = open(async ({ req }) => {
  const p = await twilioForm(req, '/api/webhooks/sms')
  if (!p.From || !p.Body) return twiml()
  const ws = await workspaceFor({ phone_number: p.To })
  // Twilio retries on timeouts; the message id keeps us from saving twice
  if (p.MessageSid && (await one('api_sync_logs', { workspace_id: ws.id, event: `sms:${p.MessageSid}` }))) return twiml()
  await logSync(ws.id, 'twilio', `sms:${p.MessageSid ?? 'test'}`, true)
  const { contact } = await upsertContact(ws.id, { phone: p.From, source: 'sms' })
  await receive(ws, await openConversation(ws, contact, 'sms'), contact, p.Body.slice(0, 1600), JSON.stringify(p))
  return twiml()
})
