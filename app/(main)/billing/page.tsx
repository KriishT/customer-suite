import { CreditCard, Zap, MessageSquare, Mail, Phone, MessageCircle } from 'lucide-react'

const usageItems = [
  { label: 'Chat messages', icon: MessageSquare, color: 'text-indigo-500', units: 0, rate: '$0.002', total: '$0.00' },
  { label: 'SMS messages', icon: MessageCircle, color: 'text-green-500', units: 0, rate: '$0.01', total: '$0.00' },
  { label: 'Emails sent', icon: Mail, color: 'text-blue-500', units: 0, rate: '$0.001', total: '$0.00' },
  { label: 'Voice minutes', icon: Phone, color: 'text-orange-500', units: 0, rate: '$0.05', total: '$0.00' },
  { label: 'AI responses', icon: Zap, color: 'text-purple-500', units: 0, rate: '$0.003', total: '$0.00' },
]

export default function BillingPage() {
  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Billing</h1>
          <p className="text-sm text-gray-500 mt-1">Pay-as-you-go — only pay for what you use</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors">
          <CreditCard size={14} />
          Manage Payment
        </button>
      </div>

      {/* Current Balance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-8">
        <div className="lg:col-span-1 bg-gradient-to-br from-indigo-600 to-indigo-500 rounded-2xl p-6 text-white">
          <p className="text-indigo-200 text-xs font-semibold uppercase tracking-wide mb-1">Current Month</p>
          <p className="text-4xl font-bold">$0.00</p>
          <p className="text-indigo-200 text-xs mt-2">Billed on Apr 1, 2026</p>
          <div className="mt-4 pt-4 border-t border-indigo-400">
            <p className="text-xs text-indigo-200">Setup fee</p>
            <p className="text-sm font-semibold text-white">$500.00 — Paid ✓</p>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-sm font-bold text-gray-900 mb-1">Payment Method</h2>
          <p className="text-xs text-gray-400 mb-4">Auto-charged monthly for usage</p>
          <div className="flex items-center gap-4 p-4 border border-dashed border-gray-200 rounded-xl">
            <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
              <CreditCard size={18} className="text-gray-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700">No card on file</p>
              <p className="text-xs text-gray-400">Add a payment method to enable usage billing</p>
            </div>
            <button className="ml-auto px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl hover:bg-indigo-700 transition-colors">
              Add Card
            </button>
          </div>
        </div>
      </div>

      {/* Usage Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mb-5">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-900">Usage This Month</h2>
          <select className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-600 focus:outline-none">
            <option>March 2026</option>
            <option>February 2026</option>
          </select>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Channel</th>
              <th className="text-left text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Units Used</th>
              <th className="text-left text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Rate</th>
              <th className="text-right text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Total</th>
            </tr>
          </thead>
          <tbody>
            {usageItems.map((item) => (
              <tr key={item.label} className="border-b border-gray-50 last:border-0">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <item.icon size={14} className={item.color} />
                    <span className="text-sm text-gray-700 font-medium">{item.label}</span>
                  </div>
                </td>
                <td className="px-5 py-3 text-sm text-gray-500">{item.units}</td>
                <td className="px-5 py-3 text-sm text-gray-500">{item.rate} / unit</td>
                <td className="px-5 py-3 text-sm font-semibold text-gray-900 text-right">{item.total}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-gray-50">
              <td colSpan={3} className="px-5 py-3 text-sm font-bold text-gray-900">Total</td>
              <td className="px-5 py-3 text-sm font-bold text-gray-900 text-right">$0.00</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* No hidden fees notice */}
      <div className="bg-green-50 border border-green-100 rounded-2xl p-4 flex items-center gap-3">
        <span className="text-green-500 text-lg">✓</span>
        <p className="text-sm text-green-700 font-medium">No hidden fees. No subscriptions. No per-seat pricing. You only pay for usage.</p>
      </div>
    </div>
  )
}