import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'
import { logWebhookFailure } from '@/lib/webhook-logger'

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    
    const from = formData.get('From') as string
    const body = formData.get('Body') as string
    const to = formData.get('To') as string

    console.log('📱 Incoming SMS from:', from, 'Body:', body)

    if (!from || !body) {
      return new Response('<?xml version="1.0" encoding="UTF-8"?><Response></Response>', {
        headers: { 'Content-Type': 'text/xml' },
      })
    }

    const supabase = createAdminClient()

    // Find workspace by phone number
    const { data: workspace } = await supabase
      .from('workspaces')
      .select('id')
      .eq('id', process.env.DEFAULT_WORKSPACE_ID!)
      .single()

    const workspaceId = workspace?.id || process.env.DEFAULT_WORKSPACE_ID!

    // Find or create contact by phone number
    let contact = null
    const { data: existing } = await supabase
      .from('contacts')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('phone', from)
      .single()

    if (existing) {
      contact = existing
    } else {
      const { data: newContact } = await supabase
        .from('contacts')
        .insert({
          workspace_id: workspaceId,
          phone: from,
          full_name: from,
          channel_source: 'sms',
        })
        .select()
        .single()
      contact = newContact
    }

    // Find existing open SMS conversation or create new one
    let conversation = null
    const { data: existingConv } = await supabase
      .from('conversations')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('contact_id', contact?.id)
      .eq('channel', 'sms')
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (existingConv) {
      conversation = existingConv
    } else {
      const { data: newConv } = await supabase
        .from('conversations')
        .insert({
          workspace_id: workspaceId,
          contact_id: contact?.id,
          channel: 'sms',
          status: 'open',
        })
        .select()
        .single()
      conversation = newConv
    }

    // Save message
    await supabase.from('messages').insert({
      conversation_id: conversation?.id,
      workspace_id: workspaceId,
      sender_type: 'customer',
      content: body,
      channel: 'sms',
      metadata: { from, to },
    })

    // Update conversation last_message_at
    await supabase
      .from('conversations')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', conversation?.id)

    // Log usage
    await supabase.from('usage_logs').insert({
      workspace_id: workspaceId,
      channel: 'sms',
      event_type: 'sms_received',
      units: 1,
      cost_usd: 0.0075,
      metadata: { from, to },
    })

    console.log('✅ SMS saved to inbox')

    // Return empty TwiML response
    return new Response('<?xml version="1.0" encoding="UTF-8"?><Response></Response>', {
      headers: { 'Content-Type': 'text/xml' },
    })
  } catch (err) {
    console.error('❌ SMS webhook error:', err)
    await logWebhookFailure({
      service: 'twilio',
      event: 'sms_inbound',
      error: err,
    })
    return new Response('<?xml version="1.0" encoding="UTF-8"?><Response></Response>', {
      headers: { 'Content-Type': 'text/xml' },
    })
  }
}