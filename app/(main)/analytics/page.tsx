import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { MessageSquare, Mail, Phone, MessageCircle, TrendingUp, Send } from 'lucide-react'
import DateRangeSelector from './DateRangeSelector'

interface PageProps {
  searchParams: Promise<{ range?: string }>
}

function getFromDate(range: string): string | null {
  const now = new Date()
  if (range === '7d') return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
  if (range === '30d') return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
  if (range === 'month') return new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  return null
}

function formatDuration(minutes: number | null): string {
  if (minutes === null) return '—'
  if (minutes < 1) return `${Math.round(minutes * 60)}s`
  if (minutes < 60) return `${Math.round(minutes)}m`
  return `${(minutes / 60).toFixed(1)}h`
}

export default async function AnalyticsPage({ searchParams }: PageProps) {
  const { range = '30d' } = await searchParams
  const fromDate = getFromDate(range)

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: userData } = await supabase
    .from('users')
    .select('workspace_id')
    .eq('id', user.id)
    .single()

  const workspaceId = userData?.workspace_id

  // Build queries with optional date filter
  const applyDate = (q: any) =>
    fromDate ? q.gte('created_at', fromDate) : q

  const [
    { data: convData },
    { count: emailsCollected },
    { data: emailsSentData },
    { data: voiceData },
    { data: msgData },
  ] = await Promise.all([
    applyDate(supabase.from('conversations').select('channel, tags').eq('workspace_id', workspaceId)),
    applyDate(supabase.from('contacts').select('*', { count: 'exact', head: true }).eq('workspace_id', workspaceId).not('email', 'is', null)),
    applyDate(supabase.from('usage_logs').select('units').eq('workspace_id', workspaceId).in('event_type', ['email_sent', 'broadcast_sent'])),
    applyDate(supabase.from('usage_logs').select('units').eq('workspace_id', workspaceId).eq('channel', 'voice')),
    applyDate(supabase.from('messages').select('conversation_id, sender_type, created_at, channel').eq('workspace_id', workspaceId).in('sender_type', ['customer', 'agent', 'ai']).order('created_at', { ascending: true })),
  ])

  // Channel counts
  const channelCounts: Record<string, number> = { chat: 0, email: 0, sms: 0, voice: 0 }
  convData?.forEach((c: any) => { if (c.channel in channelCounts) channelCounts[c.channel]++ })
  const totalConversations = Object.values(channelCounts).reduce((a, b) => a + b, 0)

  // Emails sent
  const emailsSent = emailsSentData?.reduce((s: number, r: any) => s + r.units, 0) ?? 0

  // Voice minutes
  const voiceMinutes = voiceData?.reduce((s: number, r: any) => s + r.units, 0) ?? 0

  // Inquiry types from tags
  const tagCounts: Record<string, number> = { Support: 0, Refund: 0, Shipping: 0, Sales: 0, Technical: 0, Other: 0 }
  const knownTags = new Set(['support', 'refund', 'shipping', 'sales', 'technical'])
  convData?.forEach((c: any) => {
    ;(c.tags ?? []).forEach((tag: string) => {
      const key = tag.charAt(0).toUpperCase() + tag.slice(1).toLowerCase()
      if (knownTags.has(tag.toLowerCase())) tagCounts[key] = (tagCounts[key] ?? 0) + 1
      else tagCounts.Other++
    })
  })

  // Response time calculation
  const convTrack: Record<string, { customerTime: Date | null; responseTime: Date | null; channel: string }> = {}
  msgData?.forEach((msg: any) => {
    if (!convTrack[msg.conversation_id]) {
      convTrack[msg.conversation_id] = { customerTime: null, responseTime: null, channel: msg.channel }
    }
    const t = convTrack[msg.conversation_id]
    if (msg.sender_type === 'customer' && !t.customerTime) {
      t.customerTime = new Date(msg.created_at)
    } else if ((msg.sender_type === 'agent' || msg.sender_type === 'ai') && !t.responseTime && t.customerTime) {
      t.responseTime = new Date(msg.created_at)
    }
  })
  const channelTimes: Record<string, number[]> = { chat: [], email: [], sms: [], voice: [] }
  Object.values(convTrack).forEach(t => {
    if (t.customerTime && t.responseTime && t.channel in channelTimes) {
      const mins = (t.responseTime.getTime() - t.customerTime.getTime()) / 60000
      if (mins > 0) channelTimes[t.channel].push(mins)
    }
  })
  const avgTime = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null

  const channels = [
    { label: 'Chat', icon: MessageSquare, color: 'text-indigo-500', key: 'chat' },
    { label: 'Email', icon: Mail, color: 'text-blue-500', key: 'email' },
    { label: 'SMS', icon: MessageCircle, color: 'text-green-500', key: 'sms' },
    { label: 'Voice', icon: Phone, color: 'text-orange-500', key: 'voice' },
  ].map(ch => ({
    ...ch,
    conversations: channelCounts[ch.key],
    percentage: totalConversations > 0 ? Math.round((channelCounts[ch.key] / totalConversations) * 100) : 0,
    avgResponse: formatDuration(avgTime(channelTimes[ch.key])),
  }))

  const stats = [
    { label: 'Total Conversations', value: String(totalConversations), icon: MessageSquare, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Emails Sent', value: String(emailsSent), icon: Send, color: 'bg-blue-50 text-blue-600' },
    { label: 'Emails Collected', value: String(emailsCollected ?? 0), icon: Mail, color: 'bg-green-50 text-green-600' },
    { label: 'Voice Minutes', value: String(voiceMinutes), icon: Phone, color: 'bg-orange-50 text-orange-600' },
  ]

  const inquiryTypes = [
    { label: 'Support', count: tagCounts.Support, color: 'bg-indigo-500' },
    { label: 'Refund', count: tagCounts.Refund, color: 'bg-red-400' },
    { label: 'Shipping', count: tagCounts.Shipping, color: 'bg-green-500' },
    { label: 'Sales', count: tagCounts.Sales, color: 'bg-blue-500' },
    { label: 'Technical', count: tagCounts.Technical, color: 'bg-orange-500' },
    { label: 'Other', count: tagCounts.Other, color: 'bg-gray-400' },
  ]

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">Track your support performance</p>
        </div>
        <DateRangeSelector current={range} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-start gap-4">
              <div className={`p-2.5 rounded-xl ${stat.color}`}>
                <Icon size={18} />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{stat.label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-0.5">{stat.value}</p>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-5">Conversations by Channel</h2>
          <div className="space-y-4">
            {channels.map((ch) => (
              <div key={ch.label} className="flex items-center gap-4">
                <ch.icon size={16} className={ch.color} />
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-gray-700 font-medium">{ch.label}</span>
                    <span className="text-sm font-bold text-gray-900">{ch.conversations}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${ch.percentage}%` }} />
                  </div>
                </div>
                <span className="text-xs text-gray-400 w-8 text-right">{ch.percentage}%</span>
              </div>
            ))}
          </div>
          {totalConversations === 0 && (
            <div className="text-center py-6"><p className="text-sm text-gray-400">No data yet</p></div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide mb-5">Inquiry Types</h2>
          <div className="space-y-3">
            {inquiryTypes.map((type) => (
              <div key={type.label} className="flex items-center gap-3">
                <span className={`w-2.5 h-2.5 rounded-full ${type.color}`} />
                <span className="text-sm text-gray-700 flex-1">{type.label}</span>
                <span className="text-sm font-bold text-gray-900">{type.count}</span>
              </div>
            ))}
          </div>
          {inquiryTypes.every(t => t.count === 0) && (
            <div className="text-center py-4"><p className="text-sm text-gray-400">No data yet</p></div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">
            <TrendingUp size={16} className="text-blue-600" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-gray-900">Response Times</h2>
            <p className="text-xs text-gray-400">Average time from first customer message to first agent or AI reply</p>
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {channels.map((ch) => (
            <div key={ch.label} className="text-center p-4 bg-gray-50 rounded-xl">
              <ch.icon size={18} className={`${ch.color} mx-auto mb-2`} />
              <p className="text-xs text-gray-500 font-medium">{ch.label}</p>
              <p className="text-xl font-bold text-gray-900 mt-1">{ch.avgResponse}</p>
              <p className="text-xs text-gray-400">avg response</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
