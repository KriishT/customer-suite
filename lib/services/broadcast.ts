import 'server-only'
import { appUrl } from '../env'
import { RATES } from '../rates'
import { db, newId, now } from '../store'
import type { Broadcast, Contact, Recipient, Workspace } from '../types'
import { logUsage, notify } from './log'
import { sendEmail } from './send'

export const BATCH = 100

/** Everyone with any of the tags (or everyone, if none), one per email address, minus unsubscribes. */
export async function audience(workspace_id: string, tags: string[]) {
  const all = await db().list('contacts', { workspace_id })
  const tagged = all.filter((c) => !tags.length || c.tags.some((t) => tags.includes(t)))
  const seen = new Set<string>()
  const people: Contact[] = []
  for (const c of tagged) {
    if (!c.email || c.unsubscribed || seen.has(c.email)) continue
    seen.add(c.email)
    people.push(c)
  }
  return { people, excluded: tagged.length - people.length, cost: +(people.length * RATES.broadcast_email).toFixed(2), batches: Math.ceil(people.length / BATCH) }
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export function render(body: string, contact: Contact, recipientId: string) {
  const text = body.replace(/\{\{\s*first_name\s*\}\}/g, contact.full_name.split(' ')[0])
  const unsubscribe = `${appUrl()}/unsubscribe/${recipientId}`
  return {
    text: `${text}\n\nUnsubscribe: ${unsubscribe}`,
    html: `<div style="font-family:sans-serif;white-space:pre-wrap">${escape(text)}</div><p style="font:12px sans-serif"><a href="${unsubscribe}">Unsubscribe</a></p><img src="${appUrl()}/api/track/${recipientId}" width="1" height="1" alt="">`,
  }
}

async function sendRecipients(ws: Workspace, b: Broadcast, list: Recipient[]) {
  const contacts = new Map((await db().list('contacts', { workspace_id: ws.id })).map((c) => [c.id, c]))
  for (let i = 0; i < list.length; i += BATCH) {
    // Ten at a time inside a batch keeps us under provider rate limits
    const batch = list.slice(i, i + BATCH)
    for (let j = 0; j < batch.length; j += 10) {
      await Promise.all(batch.slice(j, j + 10).map(async (r) => {
        const contact = contacts.get(r.contact_id)
        if (!contact || contact.unsubscribed) return db().update('broadcast_recipients', { id: r.id, workspace_id: ws.id }, { status: 'failed', error: 'Unsubscribed or removed' })
        const mail = render(b.body, contact, r.id)
        const res = await sendEmail(ws, r.email, b.subject, mail.text, mail.html)
        await db().update('broadcast_recipients', { id: r.id, workspace_id: ws.id }, { status: res.delivery === 'failed' ? 'failed' : 'sent', error: res.error ?? null })
        if (res.delivery !== 'failed') await logUsage(ws.id, 'broadcast_email')
      }))
    }
  }
  const failed = (await db().list('broadcast_recipients', { workspace_id: ws.id, broadcast_id: b.id })).filter((r) => r.status === 'failed').length
  await db().update('broadcasts', { id: b.id, workspace_id: ws.id }, { status: failed ? 'failed' : 'complete' })
  if (failed) await notify(ws.id, `${failed} broadcast emails failed: ${b.subject}`, '/broadcasts', b.created_by)
}

export async function sendBroadcast(ws: Workspace, userId: string, input: { subject: string; body: string; tags: string[] }) {
  const { people } = await audience(ws.id, input.tags)
  const b: Broadcast = { id: newId(), workspace_id: ws.id, ...input, status: 'sending', created_by: userId, created_at: now() }
  await db().insert('broadcasts', [b])
  const recipients: Recipient[] = people.map((c) => ({ id: newId(), workspace_id: ws.id, broadcast_id: b.id, contact_id: c.id, email: c.email!, status: 'queued', opened_at: null, error: null, created_at: now() }))
  await db().insert('broadcast_recipients', recipients)
  await sendRecipients(ws, b, recipients)
  return { id: b.id, recipients: recipients.length }
}

export async function retryBroadcast(ws: Workspace, b: Broadcast) {
  const failed = (await db().list('broadcast_recipients', { workspace_id: ws.id, broadcast_id: b.id })).filter((r) => r.status === 'failed')
  await sendRecipients(ws, b, failed)
}
