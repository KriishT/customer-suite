import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'
import twilio from 'twilio'
import { withRetry } from '@/lib/retry'
import { logApiCall } from '@/lib/webhook-logger'

const client = twilio(
  process.env.TWILIO_API_KEY!,
  process.env.TWILIO_API_SECRET!,
  { accountSid: process.env.TWILIO_ACCOUNT_SID! }
)

export async function POST(request: Request) {
  let to: string | undefined
  let workspaceId: string | undefined
  try {
    let body: string | undefined
    let conversationId: string | undefined
    ;({ to, body, workspaceId, conversationId } = await request.json())

    if (!to || !body) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Send SMS via Twilio
    const message = await withRetry<Awaited<ReturnType<typeof client.messages.create>>>(
      () => client.messages.create({
        body: body!,
        from: process.env.TWILIO_PHONE_NUMBER!,
        to: to!,
      }),
      {
        maxAttempts: 3,
        onRetry: (attempt, err) => console.warn(`⚠️ SMS send retry ${attempt}:`, err),
      }
    )

    console.log('✅ SMS sent:', message.sid)

    const supabase = createAdminClient()

    // Save message to conversation
    if (conversationId) {
      await supabase.from('messages').insert({
        conversation_id: conversationId,
        workspace_id: workspaceId,
        sender_type: 'agent',
        content: body,
        channel: 'sms',
        metadata: { to, twilio_sid: message.sid },
      })

      await supabase
        .from('conversations')
        .update({ last_message_at: new Date().toISOString() })
        .eq('id', conversationId)
    }

    // Log usage
    await supabase.from('usage_logs').insert({
      workspace_id: workspaceId,
      channel: 'sms',
      event_type: 'sms_sent',
      units: 1,
      cost_usd: 0.0075,
      metadata: { to, twilio_sid: message.sid },
    })

    return NextResponse.json({ success: true, sid: message.sid })
  } catch (err: any) {
    console.error('❌ SMS send error:', err)
    await logApiCall({
      workspace_id: workspaceId,
      service: 'twilio',
      event: 'sms_sent',
      status: 'failed',
      metadata: { to, error: (err as any)?.message },
    })
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
