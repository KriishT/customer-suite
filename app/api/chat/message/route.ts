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

    // Tag conversation as escalated when an agent first replies, remove "Agent Needed"
    if (senderType === 'agent') {
      const { data: conv } = await supabase
        .from('conversations')
        .select('tags')
        .eq('id', conversationId)
        .single()
      const tags: string[] = conv?.tags || []
      if (!tags.includes('Agent Handling')) {
        const updatedTags = tags.filter(t => t !== 'Agent Needed').concat('Agent Handling')
        await supabase
          .from('conversations')
          .update({ tags: updatedTags })
          .eq('id', conversationId)
      }
    }

    // Resolve workspaceId from conversation if widget didn't send it
    let effectiveWorkspaceId = workspaceId
    if (!effectiveWorkspaceId) {
      const { data: conv } = await supabase
        .from('conversations')
        .select('workspace_id')
        .eq('id', conversationId)
        .single()
      effectiveWorkspaceId = conv?.workspace_id
    }

    // Log usage for chat message
    if (effectiveWorkspaceId) {
      await supabase.from('usage_logs').insert({
        workspace_id: effectiveWorkspaceId,
        channel: 'chat',
        event_type: 'chat_message',
        units: 1,
        cost_usd: 0.002,
        metadata: { sender_type: senderType || 'customer', conversation_id: conversationId },
      })
    }

    // Auto-respond only for customer messages
    if (effectiveWorkspaceId && (senderType === 'customer' || !senderType)) {
      try {
        const { data: aiSettings } = await supabase
          .from('ai_configs')
          .select('*')
          .eq('workspace_id', effectiveWorkspaceId)
          .single()

        const channelsEnabled = aiSettings?.channels_enabled as Record<string, boolean> | null
        if (aiSettings && channelsEnabled?.auto_respond && channelsEnabled?.chat) {
          // Check if any agent has ever replied in this conversation
          const { count: agentCount } = await supabase
            .from('messages')
            .select('id', { count: 'exact', head: true })
            .eq('conversation_id', conversationId)
            .eq('sender_type', 'agent')

          if (!agentCount || agentCount === 0) {
            const { data: recentMessages } = await supabase
              .from('messages')
              .select('content, sender_type')
              .eq('conversation_id', conversationId)
              .order('created_at', { ascending: false })
              .limit(10)

            if (recentMessages) {
              const claudeMessages = recentMessages
                .reverse()
                .map((m: { sender_type: string; content: string }) => ({
                  role: (m.sender_type === 'customer' ? 'user' : 'assistant') as 'user' | 'assistant',
                  content: m.content,
                }))

              if (claudeMessages[claudeMessages.length - 1]?.role === 'user') {
                const { generateAiReply } = await import('@/lib/ai')
                const aiReply = await generateAiReply(aiSettings, claudeMessages)

                if (aiReply) {
                  await supabase.from('messages').insert({
                    conversation_id: conversationId,
                    workspace_id: effectiveWorkspaceId,
                    sender_type: 'ai',
                    content: aiReply,
                    channel: 'chat',
                  })

                  // Tag conversation if AI is escalating to a human
                  const escalationKeywords = ['team member', 'human', 'agent', 'connect you', 'colleague', 'staff']
                  const isEscalating = escalationKeywords.some(kw => aiReply.toLowerCase().includes(kw))
                  if (isEscalating) {
                    const { data: convData } = await supabase
                      .from('conversations')
                      .select('tags')
                      .eq('id', conversationId)
                      .single()
                    const existingTags: string[] = convData?.tags || []
                    if (!existingTags.includes('Agent Needed')) {
                      await supabase
                        .from('conversations')
                        .update({ tags: [...existingTags, 'Agent Needed'] })
                        .eq('id', conversationId)
                    }
                  }

                  await supabase.from('usage_logs').insert({
                    workspace_id: effectiveWorkspaceId,
                    channel: 'ai',
                    event_type: 'ai_response',
                    units: 1,
                    cost_usd: 0.003,
                    metadata: { conversation_id: conversationId, type: 'auto_respond' },
                  })
                }
              }
            }
          }
        }
      } catch (aiErr) {
        console.error('❌ AI auto-respond error:', aiErr)
      }
    }

    return NextResponse.json({ message })
  } catch (err) {
    console.log('❌ Server error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
