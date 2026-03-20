import { MessageSquare, Mail, Phone, MessageCircle, Clock, TrendingUp } from 'lucide-react'

const stats = [
  { label: 'Total Conversations', value: '0', icon: MessageSquare, color: 'bg-indigo-50 text-indigo-600' },
  { label: 'Avg Response Time', value: '—', icon: Clock, color: 'bg-blue-50 text-blue-600' },
  { label: 'Emails Collected', value: '0', icon: Mail, color: 'bg-green-50 text-green-600' },
  { label: 'Calls Handled', value: '0', icon: Phone, color: 'bg-orange-50 text-orange-600' },
]

const channels = [
  { label: 'Chat', icon: MessageSquare, color: 'text-indigo-500', conversations: 0, percentage: 0 },
  { label: 'Email', icon: Mail, color: 'text-blue-500', conversations: 0, percentage: 0 },
  { label: 'SMS', icon: MessageCircle, color: 'text-green-500', conversations: 0, percentage: 0 },
  { label: 'Voice', icon: Phone, color: 'text-orange-500', conversations: 0, percentage: 0 },
]

const inquiryTypes = [
  { label: 'Support', count: 0, color: 'bg-indigo-500' },
  { label: 'Refund', count: 0, color: 'bg-red-400' },
  { label: 'Shipping', count: 0, color: 'bg-green-500' },
  { label: 'Sales', count: 0, color: 'bg-blue-500' },
  { label: 'Technical', count: 0, color: 'bg-orange-500' },
  { label: 'Other', count: 0, color: 'bg-gray-400' },
]

export default function AnalyticsPage() {
  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">Track your support performance</p>
        </div>
        <select className="text-sm border border-gray-200 rounded-xl px-3 py-2 bg-white text-gray-600 focus:outline-none focus:border-indigo-300">
          <option>Last 30 days</option>
          <option>Last 7 days</option>
          <option>This month</option>
          <option>All time</option>
        </select>
      </div>

      {/* Stats */}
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
        {/* Channel Breakdown */}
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
                    <div
                      className="h-full bg-indigo-500 rounded-full transition-all"
                      style={{ width: `${ch.percentage}%` }}
                    />
                  </div>
                </div>
                <span className="text-xs text-gray-400 w-8 text-right">{ch.percentage}%</span>
              </div>
            ))}
          </div>
          {channels.every(c => c.conversations === 0) && (
            <div className="text-center py-6">
              <p className="text-sm text-gray-400">No data yet</p>
            </div>
          )}
        </div>

        {/* Inquiry Types */}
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
            <div className="text-center py-4">
              <p className="text-sm text-gray-400">No data yet</p>
            </div>
          )}
        </div>
      </div>

      {/* Response Time */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">
            <TrendingUp size={16} className="text-blue-600" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-gray-900">Response Times</h2>
            <p className="text-xs text-gray-400">Average time to first response by channel</p>
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {channels.map((ch) => (
            <div key={ch.label} className="text-center p-4 bg-gray-50 rounded-xl">
              <ch.icon size={18} className={`${ch.color} mx-auto mb-2`} />
              <p className="text-xs text-gray-500 font-medium">{ch.label}</p>
              <p className="text-xl font-bold text-gray-900 mt-1">—</p>
              <p className="text-xs text-gray-400">avg response</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}