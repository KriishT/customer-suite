import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'

function toCSV(rows: Record<string, any>[]): string {
  if (!rows.length) return ''
  const headers = Object.keys(rows[0])
  const lines = [
    headers.join(','),
    ...rows.map(row =>
      headers.map(h => {
        const val = row[h] ?? ''
        const str = typeof val === 'object' ? JSON.stringify(val) : String(val)
        return `"${str.replace(/"/g, '""')}"`
      }).join(',')
    ),
  ]
  return lines.join('\n')
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const workspaceId = searchParams.get('workspaceId')
  const type = searchParams.get('type')

  if (!workspaceId || !type) {
    return NextResponse.json({ error: 'Missing params' }, { status: 400 })
  }

  const supabase = createAdminClient()
  let csv = ''
  let filename = ''

  if (type === 'contacts') {
    const { data } = await supabase
      .from('contacts')
      .select('id, full_name, email, phone, channel_source, tags, created_at')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })
    csv = toCSV(data ?? [])
    filename = 'contacts.csv'
  } else if (type === 'conversations') {
    const { data } = await supabase
      .from('conversations')
      .select('id, channel, status, tags, subject, last_message_at, created_at')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })
    csv = toCSV(data ?? [])
    filename = 'conversations.csv'
  } else if (type === 'usage') {
    const { data } = await supabase
      .from('usage_logs')
      .select('id, channel, event_type, units, cost_usd, created_at')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })
    csv = toCSV(data ?? [])
    filename = 'usage_logs.csv'
  } else {
    return NextResponse.json({ error: 'Invalid type' }, { status: 400 })
  }

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
