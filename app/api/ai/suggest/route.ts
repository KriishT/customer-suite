import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'
import { generateAiReply } from '@/lib/ai'

export async function POST(request: Request) {
  try {
    const { conversationId, workspaceId } = await request.json()
    if (!conversationId || !workspaceId) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    }

    const supabase = createAdminClient()

    const [{ data: aiSettings }, { data: recentMessages }] = await Promise.all([
      supabase.from('ai_configs').select('*').eq('workspace_id', workspaceId).single(),
      supabase
        .from('messages')
        .select('content, sender_type')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(10),
    ])

    if (!recentMessages || recentMessages.length === 0) {
      return NextResponse.json({ error: 'No messages found' }, { status: 400 })
    }

    const claudeMessages = recentMessages
      .reverse()
      .map((m: { sender_type: string; content: string }) => ({
        role: (m.sender_type === 'customer' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: m.content,
      }))

    if (claudeMessages[claudeMessages.length - 1]?.role !== 'user') {
      return NextResponse.json({ error: 'No customer message to respond to' }, { status: 400 })
    }

    const suggestion = await generateAiReply(aiSettings ?? {}, claudeMessages)

    await supabase.from('usage_logs').insert({
      workspace_id: workspaceId,
      channel: 'ai',
      event_type: 'ai_response',
      units: 1,
      cost_usd: 0.003,
      metadata: { conversation_id: conversationId, type: 'suggestion' },
    })

    return NextResponse.json({ suggestion })
  } catch (err: any) {
    console.error('❌ AI suggest error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
