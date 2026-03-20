import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse } from 'next/server'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(request: Request) {
  try {
    const { subject, body, workspaceId, tag, fromName } = await request.json()

    if (!subject || !body || !workspaceId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const supabase = createAdminClient()

    // Get contacts filtered by tag or all contacts
    let query = supabase
      .from('contacts')
      .select('*')
      .eq('workspace_id', workspaceId)
      .not('email', 'is', null)

    if (tag && tag !== 'all') {
      query = query.contains('tags', [tag])
    }

    const { data: contacts, error: contactsError } = await query

    if (contactsError) {
      return NextResponse.json({ error: contactsError.message }, { status: 500 })
    }

    if (!contacts || contacts.length === 0) {
      return NextResponse.json({ error: 'No contacts found' }, { status: 400 })
    }

    console.log(`🔵 Sending broadcast to ${contacts.length} contacts`)

    // Send to each contact
    const results = await Promise.allSettled(
      contacts.map(async (contact) => {
        const { data, error } = await resend.emails.send({
          from: `${fromName || 'Support'} <onboarding@resend.dev>`,
          to: [contact.email],
          subject,
          text: body,
        })

        if (error) {
          console.error(`❌ Failed to send to ${contact.email}:`, error)
          return { success: false, email: contact.email }
        }

        // Log each send
        await supabase.from('usage_logs').insert({
          workspace_id: workspaceId,
          channel: 'email',
          event_type: 'broadcast_sent',
          units: 1,
          cost_usd: 0.001,
          metadata: {
            to: contact.email,
            subject,
            resend_id: data?.id,
          },
        })

        return { success: true, email: contact.email }
      })
    )

    const successful = results.filter(r => r.status === 'fulfilled' && (r.value as any).success).length
    const failed = results.length - successful

    console.log(`✅ Broadcast complete: ${successful} sent, ${failed} failed`)

    return NextResponse.json({
      success: true,
      sent: successful,
      failed,
      total: contacts.length,
    })
  } catch (err) {
    console.error('❌ Server error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}