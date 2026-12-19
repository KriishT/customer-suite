import { z } from 'zod'
import { authed, body } from '@/lib/http'
import { db } from '@/lib/store'

const minutes = z.number().int().min(1, 'Reply targets must be at least 1 minute').max(10080)

export const PUT = authed(async ({ req, session }) => {
  const input = await body(req, z.object({
    name: z.string().trim().min(1, 'Enter a workspace name').max(80),
    support_email: z.email('Enter a valid support email'),
    timezone: z.string().refine((tz) => { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true } catch { return false } }, 'Unknown time zone'),
    greeting: z.string().trim().min(1).max(200),
    monthly_budget: z.number().min(0).max(1000000),
    reply_targets: z.object({ chat: minutes, email: minutes, sms: minutes, voice: minutes }),
  }))
  await db().update('workspaces', { id: session.workspace.id }, input)
}, 'admin')
