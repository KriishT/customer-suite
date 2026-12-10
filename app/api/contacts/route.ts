import { z } from 'zod'
import { authed, body, HttpError } from '@/lib/http'
import { toCsv, upsertContact } from '@/lib/services/contacts'
import { db } from '@/lib/store'

export const GET = authed(async ({ req, session }) => {
  const q = new URL(req.url).searchParams
  const search = (q.get('q') ?? '').toLowerCase()
  const tag = q.get('tag')
  const all = await db().list('contacts', { workspace_id: session.workspace.id })
  const list = all
    .filter((c) => (!tag || c.tags.includes(tag)) && (!search || `${c.full_name} ${c.email} ${c.phone}`.toLowerCase().includes(search)))
    .sort((a, b) => b.last_contact_at.localeCompare(a.last_contact_at))
  if (q.get('format') === 'csv') {
    const csv = toCsv([['name', 'email', 'phone', 'tags', 'source', 'unsubscribed', 'last_contact'],
      ...list.map((c) => [c.full_name, c.email ?? '', c.phone ?? '', c.tags.join('; '), c.source, String(c.unsubscribed), c.last_contact_at])])
    return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="contacts.csv"' } })
  }
  const counts: Record<string, number> = {}
  for (const c of all) for (const t of c.tags) counts[t] = (counts[t] ?? 0) + 1
  return {
    total: all.length, matched: list.length, counts, contacts: list.slice(0, 100),
    addedThisWeek: all.filter((c) => Date.now() - Date.parse(c.created_at) < 7 * 86400000).length,
  }
})

export const POST = authed(async ({ req, session }) => {
  const input = await body(req, z.object({
    full_name: z.string().trim().min(1, 'Enter a name').max(100),
    email: z.union([z.email('Enter a valid email'), z.literal('')]).default(''),
    phone: z.string().max(30).default(''),
    tags: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
  }))
  if (!input.email && !input.phone.replace(/\D/g, '')) throw new HttpError(400, 'Add an email or a phone number')
  const { created } = await upsertContact(session.workspace.id, { ...input, source: 'manual' })
  return { created }
})
