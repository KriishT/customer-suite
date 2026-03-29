import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { userId, email, workspaceId, role, fullName } = await request.json()
    if (!userId || !workspaceId) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    }

    const supabase = createAdminClient()

    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('id', userId)
      .single()

    if (!existing) {
      await supabase.from('users').insert({
        id: userId,
        workspace_id: workspaceId,
        email,
        full_name: fullName || email,
        role: role || 'agent',
      })
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
