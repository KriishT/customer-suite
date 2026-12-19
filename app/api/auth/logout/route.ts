import { cookies } from 'next/headers'
import { isDemo } from '@/lib/env'
import { open } from '@/lib/http'
import { authClient, DEMO_COOKIE, WS_COOKIE } from '@/lib/session'

export const POST = open(async () => {
  const jar = await cookies()
  if (!isDemo()) await (await authClient()).auth.signOut()
  jar.delete(DEMO_COOKIE)
  jar.delete(WS_COOKIE)
})
