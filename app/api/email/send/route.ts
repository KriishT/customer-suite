import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { logApiCall } from '@/lib/webhook-logger'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(request: Request) {
  try {
    const { to, subject, body, workspaceId, conversationId, fromName } = await request.json()

    if (!to || !subject || !body || !workspaceId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Send email via Resend
    const { data, error: sendError } = await resend.emails.send({
      from: `${fromName || 'Support'} <onboarding@resend.dev>`,
      to: [to],
      subject,
      text: body,
    })

    if (sendError) {
      console.error('❌ Resend error:', sendError)
      await logApiCall({
        workspace_id: workspaceId,
        service: 'resend',
        event: 'email_sent',
        status: 'failed',
        metadata: { to, subject, error: sendError.message },
      })
      return NextResponse.json({ error: sendError.message }, { status: 500 })
    }

    console.log('✅ Email sent:', data?.id)

    const supabase = createAdminClient()

    // If linked to a conversation, save as message
    if (conversationId) {
      await supabase.from('messages').insert({
        conversation_id: conversationId,
        workspace_id: workspaceId,
        sender_type: 'agent',
        content: `📧 Email sent: ${subject}\n\n${body}`,
        channel: 'email',
        metadata: {
          email_id: data?.id,
          to,
          subject,
        },
      })
    }

    // Log usage
    await supabase.from('usage_logs').insert({
      workspace_id: workspaceId,
      channel: 'email',
      event_type: 'email_sent',
      units: 1,
      cost_usd: 0.001,
      metadata: {
        to,
        subject,
        resend_id: data?.id,
      },
    })

    return NextResponse.json({ success: true, emailId: data?.id })
  } catch (err) {
    console.error('❌ Server error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}