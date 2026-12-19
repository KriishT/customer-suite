import { open } from '@/lib/http'
import { answer } from '@/lib/services/assistant'
import { upsertContact } from '@/lib/services/contacts'
import { openConversation, thread } from '@/lib/services/inbox'
import { notify } from '@/lib/services/log'
import { twilioForm, twiml, workspaceFor, xml } from '@/lib/services/webhook'
import { db, newId, now, one } from '@/lib/store'

const listen = (say: string) =>
  twiml(`<Gather input="speech" speechTimeout="auto" action="/api/webhooks/voice" method="POST"><Say>${xml(say)}</Say></Gather><Say>I did not hear anything. Goodbye.</Say>`)

/** AI call handler: greet, listen, answer from policies, hand off by callback. The transcript is saved to the inbox. */
export const POST = open(async ({ req }) => {
  const p = await twilioForm(req, '/api/webhooks/voice')
  const ws = await workspaceFor({ phone_number: p.To })
  const config = await one('ai_configs', { workspace_id: ws.id })
  const { contact } = await upsertContact(ws.id, { phone: p.From, source: 'voice' })
  const conv = await openConversation(ws, contact, 'voice', { external_id: p.CallSid ?? null })
  const save = (sender: 'customer' | 'ai', text: string) =>
    db().insert('messages', [{ id: newId(), workspace_id: ws.id, conversation_id: conv.id, sender, author: sender === 'ai' ? 'Assistant' : null, body: text, delivery: sender === 'ai' ? 'sent' : 'received', raw: null, created_at: now() }])
  const touch = (patch: object) => db().update('conversations', { id: conv.id, workspace_id: ws.id }, { last_message_at: now(), external_id: p.CallSid ?? conv.external_id, ...patch })

  const speech = p.SpeechResult?.slice(0, 1000)
  if (!config?.channels.voice) {
    await touch({ waiting_since: conv.waiting_since ?? now() })
    await save('customer', 'Called while the voice assistant was off. Call them back.')
    return twiml(`<Say>Thanks for calling ${xml(ws.name)}. Nobody can take your call right now. We will get back to you.</Say>`)
  }
  if (!speech) return listen(`Thanks for calling ${ws.name}. How can I help?`)

  await save('customer', speech)
  const result = await answer(config, await thread(ws.id, conv.id))
  const line = result.handoff ? 'I will ask a teammate to call you back. Goodbye.' : result.reply!
  await save('ai', line)
  await touch({ ai_replied: true, needs_human: result.handoff, waiting_since: result.handoff ? now() : null })
  if (result.handoff) {
    await notify(ws.id, `${contact.full_name} needs a call back: ${result.handoff.toLowerCase()}`, `/inbox?c=${conv.id}`)
    return twiml(`<Say>${xml(line)}</Say>`)
  }
  return listen(`${line} Anything else?`)
})
