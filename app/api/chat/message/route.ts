import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { conversationId, workspaceId, content, senderType } = await request.json()

    if (!conversationId || !content) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    }

    const supabase = createAdminClient()

    const { data: message, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        workspace_id: workspaceId,
        sender_type: senderType || 'customer',
        content,
        channel: 'chat',
      })
      .select()
      .single()

    if (error) {
      console.log('❌ Message insert error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    await supabase
      .from('conversations')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', conversationId)

    return NextResponse.json({ message })
  } catch (err) {
    console.log('❌ Server error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}