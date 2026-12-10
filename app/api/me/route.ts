import { cookies } from 'next/headers'
import { z } from 'zod'
import { canEmail, canSms, hasAi, isDemo } from '@/lib/env'
import { authed, body, HttpError } from '@/lib/http'
import { WS_COOKIE } from '@/lib/session'
import { db } from '@/lib/store'

export const GET = authed(async ({ session }) => {
  const ws = session.workspace
  const ids = session.memberships.map((m) => m.workspace_id)
  const [workspaces, members, tags, conversations, notes] = await Promise.all([
    db().list('workspaces', {}),
    db().list('users', { workspace_id: ws.id }),
    db().list('tags', { workspace_id: ws.id }),
    db().list('conversations', { workspace_id: ws.id }),
    db().list('notifications', { workspace_id: ws.id }),
  ])
  return {
    user: { id: session.userId, name: session.member.full_name, email: session.member.email, role: session.member.role },
    workspace: ws,
    workspaces: workspaces.filter((w) => ids.includes(w.id)).map((w) => ({ id: w.id, name: w.name })),
    members: members.map((m) => ({ id: m.user_id, name: m.full_name, status: m.status })),
    tags: tags.map((t) => t.name).sort(),
    waiting: conversations.filter((c) => c.status !== 'resolved' && c.waiting_since).length,
    notifications: notes.filter((n) => !n.user_id || n.user_id === session.userId).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 15),
    mode: { demo: isDemo(), email: canEmail(), sms: canSms(), ai: hasAi() },
  }
})

export const PATCH = authed(async ({ req, session }) => {
  const input = await body(req, z.object({ workspaceId: z.string().optional(), readNotifications: z.boolean().optional() }))
  if (input.workspaceId) {
    if (!session.memberships.some((m) => m.workspace_id === input.workspaceId)) throw new HttpError(403, 'You are not in that workspace')
    ;(await cookies()).set(WS_COOKIE, input.workspaceId, { httpOnly: true, sameSite: 'lax', path: '/' })
  }
  if (input.readNotifications) {
    const notes = await db().list('notifications', { workspace_id: session.workspace.id, read: false })
    for (const n of notes.filter((n) => !n.user_id || n.user_id === session.userId))
      await db().update('notifications', { id: n.id, workspace_id: session.workspace.id }, { read: true })
  }
})
