import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { email, role, workspaceId } = await request.json()
    if (!email || !workspaceId) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    }

    const supabase = createAdminClient()

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

    const { error } = await supabase.auth.admin.inviteUserByEmail(email, {
      data: { workspace_id: workspaceId, role: role || 'agent' },
      redirectTo: `${appUrl}/auth/callback`,
    })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    try {
      await supabase.from('activity_logs').insert({
        workspace_id: workspaceId,
        action: 'user.invited',
        entity_type: 'user',
        metadata: { email, role: role || 'agent' },
      })
    } catch {}

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
