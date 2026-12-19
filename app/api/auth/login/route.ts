import { cookies } from 'next/headers'
import { z } from 'zod'
import { DEMO_ADMIN, DEMO_MEMBER } from '@/lib/demo/seed'
import { isDemo } from '@/lib/env'
import { body, HttpError, limit, open } from '@/lib/http'
import { authClient, DEMO_COOKIE } from '@/lib/session'

export const POST = open(async ({ req }) => {
  if (isDemo()) {
    const { demoRole } = await body(req, z.object({ demoRole: z.enum(['admin', 'member']).default('admin') }))
    ;(await cookies()).set(DEMO_COOKIE, demoRole === 'admin' ? DEMO_ADMIN : DEMO_MEMBER, { httpOnly: true, sameSite: 'lax', path: '/' })
    return
  }
  const { email, password } = await body(req, z.object({ email: z.email('Enter a valid email'), password: z.string().min(1, 'Enter your password') }))
  limit(`login:${email}`, 8)
  const { error } = await (await authClient()).auth.signInWithPassword({ email, password })
  if (error) throw new HttpError(401, 'That email and password do not match')
})
