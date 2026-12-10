import { z } from 'zod'
import { appUrl, isDemo } from '@/lib/env'
import { body, limit, open } from '@/lib/http'
import { authClient } from '@/lib/session'

export const POST = open(async ({ req }) => {
  const { email } = await body(req, z.object({ email: z.email('Enter a valid email') }))
  limit(`reset:${email}`, 3)
  if (isDemo()) return { message: 'Demo mode: no email is sent.' }
  await (await authClient()).auth.resetPasswordForEmail(email, { redirectTo: `${appUrl()}/auth/callback?next=/set-password` })
  // Same answer whether or not the account exists
  return { message: 'If that account exists, a reset link is on its way.' }
})
