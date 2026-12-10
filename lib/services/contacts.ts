import 'server-only'
import { db, newId, now } from '../store'
import type { Contact } from '../types'

export const normalEmail = (e?: string | null) => e?.trim().toLowerCase() || null
export const normalPhone = (p?: string | null) => {
  if (!p) return null
  const digits = p.replace(/\D/g, '')
  if (!digits) return null
  return p.trim().startsWith('+') ? `+${digits}` : digits.length === 10 ? `+1${digits}` : `+${digits}`
}

/** Find a contact by email or phone, or create one. Never makes a duplicate. */
export async function upsertContact(
  workspace_id: string,
  input: { full_name?: string | null; email?: string | null; phone?: string | null; tags?: string[]; source: Contact['source'] },
): Promise<{ contact: Contact; created: boolean }> {
  const email = normalEmail(input.email)
  const phone = normalPhone(input.phone)
  const existing =
    (email && (await db().list('contacts', { workspace_id, email }))[0]) ||
    (phone && (await db().list('contacts', { workspace_id, phone }))[0]) || null

  if (existing) {
    const placeholder = existing.full_name === 'Website visitor' || existing.full_name === existing.phone || existing.full_name === existing.email
    const patch: Partial<Contact> = {
      email: existing.email ?? email, phone: existing.phone ?? phone,
      full_name: placeholder && input.full_name ? input.full_name : existing.full_name,
      tags: [...new Set([...existing.tags, ...(input.tags ?? [])])],
      last_contact_at: now(),
    }
    await db().update('contacts', { id: existing.id, workspace_id }, patch)
    return { contact: { ...existing, ...patch }, created: false }
  }
  const contact: Contact = {
    id: newId(), workspace_id, full_name: input.full_name?.trim() || email || phone || 'Website visitor',
    email, phone, tags: input.tags ?? [], source: input.source, unsubscribed: false, created_at: now(), last_contact_at: now(),
  }
  await db().insert('contacts', [contact])
  return { contact, created: true }
}

/** Move everything from `from` onto `into`, used when a chat visitor gives an email we already know. */
export async function mergeContacts(workspace_id: string, fromId: string, intoId: string) {
  if (fromId === intoId) return
  await db().update('conversations', { workspace_id, contact_id: fromId }, { contact_id: intoId })
  await db().remove('contacts', { workspace_id, id: fromId })
}

const cell = (v: string) => {
  // Stop spreadsheet apps from running a value as a formula
  const safe = /^[=@\t\r]|^[+-](?![\d\s()]+$)/.test(v) ? `'${v}` : v
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}
export function toCsv(rows: string[][]) {
  return rows.map((r) => r.map(cell).join(',')).join('\r\n')
}
