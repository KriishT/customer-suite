import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const workspaceId = searchParams.get('workspaceId')
  if (!workspaceId) return NextResponse.json({ error: 'Missing workspaceId' }, { status: 400 })

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('workspaces')
    .select('id, name, slug, logo_url, primary_color')
    .eq('id', workspaceId)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ workspace: data })
}

export async function POST(request: Request) {
  try {
    const { workspaceId, name, primary_color, logo_url } = await request.json()
    if (!workspaceId) return NextResponse.json({ error: 'Missing workspaceId' }, { status: 400 })

    const supabase = createAdminClient()
    const updates: Record<string, string> = {}
    if (name) updates.name = name
    if (primary_color) updates.primary_color = primary_color
    if (logo_url !== undefined) updates.logo_url = logo_url

    const { error } = await supabase
      .from('workspaces')
      .update(updates)
      .eq('id', workspaceId)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
