import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const workspaceId = searchParams.get('workspaceId')
  if (!workspaceId) return NextResponse.json({ error: 'Missing workspaceId' }, { status: 400 })

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('ai_configs')
    .select('*')
    .eq('workspace_id', workspaceId)
    .single()

  if (error && error.code !== 'PGRST116') {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ settings: data ?? null })
}

export async function POST(request: Request) {
  try {
    const { workspaceId, ...settings } = await request.json()
    if (!workspaceId) return NextResponse.json({ error: 'Missing workspaceId' }, { status: 400 })

    const supabase = createAdminClient()

    // Check if a record already exists for this workspace
    const { data: existing } = await supabase
      .from('ai_configs')
      .select('id')
      .eq('workspace_id', workspaceId)
      .single()

    let data, error
    if (existing) {
      ;({ data, error } = await supabase
        .from('ai_configs')
        .update({ ...settings, updated_at: new Date().toISOString() })
        .eq('workspace_id', workspaceId)
        .select()
        .single())
    } else {
      ;({ data, error } = await supabase
        .from('ai_configs')
        .insert({ workspace_id: workspaceId, ...settings })
        .select()
        .single())
    }

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ settings: data })
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? 'Server error' }, { status: 500 })
  }
}
