import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const workspaceId = searchParams.get('workspaceId')
  if (!workspaceId) return NextResponse.json({ error: 'Missing workspaceId' }, { status: 400 })

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('users')
    .select('id, email, full_name, role, is_active, created_at')
    .eq('workspace_id', workspaceId)
    .eq('is_active', true)
    .order('created_at', { ascending: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ members: data })
}

export async function PATCH(request: Request) {
  try {
    const { userId, role, workspaceId } = await request.json()
    if (!userId || !role || !workspaceId) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const { error } = await supabase
      .from('users')
      .update({ role })
      .eq('id', userId)
      .eq('workspace_id', workspaceId)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    try {
      await supabase.from('activity_logs').insert({
        workspace_id: workspaceId,
        action: 'user.role_changed',
        entity_type: 'user',
        entity_id: userId,
        metadata: { new_role: role },
      })
    } catch {}

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  try {
    const { userId, workspaceId } = await request.json()
    if (!userId || !workspaceId) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    }

    const supabase = createAdminClient()
    const { error } = await supabase
      .from('users')
      .update({ is_active: false })
      .eq('id', userId)
      .eq('workspace_id', workspaceId)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    try {
      await supabase.from('activity_logs').insert({
        workspace_id: workspaceId,
        action: 'user.removed',
        entity_type: 'user',
        entity_id: userId,
        metadata: {},
      })
    } catch {}

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
