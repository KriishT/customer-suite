import { z } from 'zod'
import { isDemo } from '@/lib/env'
import { body, HttpError, open } from '@/lib/http'
import { authClient } from '@/lib/session'
import { db } from '@/lib/store'

export const POST = open(async ({ req }) => {
  if (isDemo()) throw new HttpError(400, 'Passwords are not used in demo mode')
  const { password } = await body(req, z.object({ password: z.string().min(8, 'Use at least 8 characters') }))
  const supabase = await authClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) throw new HttpError(401, 'This link has expired. Ask for a new one.')
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw new HttpError(400, error.message)
  await db().update('users', { user_id: data.user.id }, { status: 'active' })
})
