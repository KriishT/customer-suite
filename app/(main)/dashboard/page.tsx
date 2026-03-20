import { createClient } from '@/lib/supabase/server'
import { MessageSquare, Mail, Phone, Users } from 'lucide-react'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const stats = [
    { label: 'Total Conversations', value: '0', icon: MessageSquare, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Emails Collected', value: '0', icon: Mail, color: 'bg-blue-50 text-blue-600' },
    { label: 'Emails Sent', value: '0', icon: Mail, color: 'bg-green-50 text-green-600' },
    { label: 'Calls Handled', value: '0', icon: Phone, color: 'bg-orange-50 text-orange-600' },
  ]

  const usageItems = [
    { label: 'Chat messages', value: '0', unit: 'messages' },
    { label: 'SMS sent', value: '0', unit: 'messages' },
    { label: 'Emails sent', value: '0', unit: 'emails' },
    { label: 'AI responses', value: '0', unit: 'responses' },
    { label: 'Voice minutes', value: '0', unit: 'minutes' },
  ]

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">
          Welcome back, <span className="font-medium text-gray-700">{user?.email}</span>
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-start gap-4">
              <div className={`p-2.5 rounded-xl ${stat.color}`}>
                <Icon size={18} />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{stat.label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-0.5">{stat.value}</p>
                <p className="text-xs text-gray-400 mt-0.5">No data yet</p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Conversations */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">Recent Conversations</h2>
            <span className="text-xs text-indigo-600 font-medium cursor-pointer hover:underline">View all</span>
          </div>
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-gray-100 flex items-center justify-center mb-3">
              <MessageSquare size={20} className="text-gray-400" />
            </div>
            <p className="text-sm font-medium text-gray-700">No conversations yet</p>
            <p className="text-xs text-gray-400 mt-1 max-w-xs">
              Conversations will appear here once customers reach out via chat, email, SMS, or voice.
            </p>
          </div>
        </div>

        {/* Usage This Month */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wide">Usage This Month</h2>
            <span className="text-xs text-indigo-600 font-medium cursor-pointer hover:underline">View billing</span>
          </div>
          <div className="space-y-1">
            {usageItems.map((item) => (
              <div key={item.label} className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
                <span className="text-sm text-gray-600">{item.label}</span>
                <span className="text-sm font-semibold text-gray-900">
                  {item.value}{' '}
                  <span className="text-xs text-gray-400 font-normal">{item.unit}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-5 bg-gradient-to-r from-indigo-600 to-indigo-500 rounded-2xl p-6 flex items-center justify-between">
        <div>
          <h3 className="text-white font-bold text-base">Ready to go live?</h3>
          <p className="text-indigo-200 text-sm mt-0.5">Configure your AI assistant and start capturing conversations.</p>
        </div>
        <div className="flex gap-2">
          <button className="px-4 py-2 bg-white text-indigo-600 text-sm font-semibold rounded-xl hover:bg-indigo-50 transition-colors">
            Configure AI
          </button>
          <button className="px-4 py-2 bg-indigo-700 text-white text-sm font-semibold rounded-xl hover:bg-indigo-800 transition-colors">
            View Inbox
          </button>
        </div>
      </div>
    </div>
  )
}