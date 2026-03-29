import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')

  if (code) {
    const supabase = await createClient()
    const { data } = await supabase.auth.exchangeCodeForSession(code)

    // Create user record for invited users
    const user = data?.user
    if (user?.user_metadata?.workspace_id) {
      const admin = createAdminClient()
      const { data: existing } = await admin
        .from('users')
        .select('id')
        .eq('id', user.id)
        .single()

      if (!existing) {
        await admin.from('users').insert({
          id: user.id,
          workspace_id: user.user_metadata.workspace_id,
          email: user.email!,
          full_name: user.user_metadata.full_name || user.email!,
          role: user.user_metadata.role || 'agent',
        })
      }
    }
  }

  return NextResponse.redirect(`${origin}/inbox`)
}
