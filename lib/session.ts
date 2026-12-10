import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { isDemo } from './env'
import { db } from './store'
import type { Member, Workspace } from './types'

export const DEMO_COOKIE = 'tideline_demo'
export const WS_COOKIE = 'tideline_ws'

export async function authClient() {
  const jar = await cookies()
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (all) => {
        try { all.forEach(({ name, value, options }) => jar.set(name, value, options)) } catch {}
      },
    },
  })
}

export interface Session { userId: string; member: Member; workspace: Workspace; memberships: Member[] }

export async function getSession(): Promise<Session | null> {
  const jar = await cookies()
  let userId: string | undefined
  if (isDemo()) userId = jar.get(DEMO_COOKIE)?.value
  else userId = (await (await authClient()).auth.getUser()).data.user?.id
  if (!userId) return null

  const memberships = await db().list('users', { user_id: userId })
  const wanted = jar.get(WS_COOKIE)?.value
  const member = memberships.find((m) => m.workspace_id === wanted) ?? memberships[0]
  if (!member) return null
  const [workspace] = await db().list('workspaces', { id: member.workspace_id })
  return workspace ? { userId, member, workspace, memberships } : null
}
