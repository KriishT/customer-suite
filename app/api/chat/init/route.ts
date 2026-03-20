import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    console.log('🔵 chat/init called with:', body)

    const { workspaceId, email, name } = body

    if (!workspaceId) {
      return NextResponse.json({ error: 'Missing workspaceId' }, { status: 400 })
    }

    const supabase = createAdminClient()

    let contact = null

    if (email) {
      const { data: existing } = await supabase
        .from('contacts')
        .select('*')
        .eq('workspace_id', workspaceId)
        .eq('email', email)
        .single()

      if (existing) {
        console.log('✅ Found existing contact:', existing.id)
        contact = existing
      } else {
        console.log('🔵 Creating new contact...')
        const { data: newContact, error: contactError } = await supabase
          .from('contacts')
          .insert({
            workspace_id: workspaceId,
            email,
            full_name: name || 'Visitor',
            channel_source: 'chat',
          })
          .select()
          .single()

        if (contactError) {
          console.log('❌ Contact insert error:', contactError)
        } else {
          console.log('✅ Contact created:', newContact?.id)
          contact = newContact
        }
      }
    }

    const { data: conversation, error: convError } = await supabase
      .from('conversations')
      .insert({
        workspace_id: workspaceId,
        contact_id: contact?.id || null,
        channel: 'chat',
        status: 'open',
      })
      .select()
      .single()

    if (convError) {
      console.log('❌ Conversation insert error:', convError)
      return NextResponse.json({ error: convError.message }, { status: 500 })
    }

    console.log('✅ Conversation created:', conversation.id)

    return NextResponse.json({
      conversationId: conversation.id,
      contactId: contact?.id || null,
    })
  } catch (err) {
    console.log('❌ Server error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}