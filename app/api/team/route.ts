import { z } from 'zod'
import { createClient } from '@supabase/supabase-js'
import { appUrl, isDemo } from '@/lib/env'
import { authed, body, HttpError } from '@/lib/http'
import { logSync } from '@/lib/services/log'
import { db, newId, now, one } from '@/lib/store'

export const GET = authed(async ({ session }) => {
  const workspace_id = session.workspace.id
  const [members, conversations] = await Promise.all([db().list('users', { workspace_id }), db().list('conversations', { workspace_id })])
  const week = Date.now() - 7 * 86400000
  return members.map((m) => ({
    id: m.user_id, name: m.full_name, email: m.email, role: m.role, status: m.status,
    open: conversations.filter((c) => c.assigned_to === m.user_id && c.status !== 'resolved').length,
    resolved: conversations.filter((c) => c.assigned_to === m.user_id && c.resolved_at && Date.parse(c.resolved_at) > week).length,
  }))
})

export const POST = authed(async ({ req, session }) => {
  const input = await body(req, z.object({ email: z.email('Enter a valid email'), name: z.string().trim().min(1, 'Enter a name').max(100), role: z.enum(['admin', 'member']) }))
  const workspace_id = session.workspace.id
  const email = input.email.toLowerCase()
  if (await one('users', { workspace_id, email })) throw new HttpError(409, 'That person is already on the team')
  let user_id = newId()
  if (!isDemo()) {
    const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
    const existing = (await db().list('users', { email }))[0]
    if (existing) user_id = existing.user_id
    else {
      const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: `${appUrl()}/auth/callback` })
      await logSync(workspace_id, 'supabase', 'invite', !error, error?.message ?? null)
      if (error || !data.user) throw new HttpError(502, `Invite failed: ${error?.message}`)
      user_id = data.user.id
    }
  }
  await db().insert('users', [{ id: newId(), workspace_id, user_id, email, full_name: input.name, role: input.role, status: 'invited', created_at: now() }])
  return { simulated: isDemo() }
}, 'admin')

export const PATCH = authed(async ({ req, session }) => {
  const input = await body(req, z.object({ userId: z.string(), role: z.enum(['admin', 'member']).optional(), remove: z.boolean().optional() }))
  const workspace_id = session.workspace.id
  if (input.userId === session.userId) throw new HttpError(400, 'You cannot change your own access')
  if (!(await one('users', { workspace_id, user_id: input.userId }))) throw new HttpError(404, 'Not on this team')
  if (input.remove) {
    await db().remove('users', { workspace_id, user_id: input.userId })
    await db().update('conversations', { workspace_id, assigned_to: input.userId }, { assigned_to: null })
  } else if (input.role) await db().update('users', { workspace_id, user_id: input.userId }, { role: input.role })
}, 'admin')
