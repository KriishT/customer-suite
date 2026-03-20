'use client'

import { useState } from 'react'
import { Bot, Save, MessageSquare, Mail, Phone, MessageCircle } from 'lucide-react'

export default function AIAssistantPage() {
  const [tone, setTone] = useState('professional')
  const [description, setDescription] = useState('')
  const [industry, setIndustry] = useState('')
  const [allowedActions, setAllowedActions] = useState('')
  const [forbiddenActions, setForbiddenActions] = useState('')
  const [escalationRules, setEscalationRules] = useState('')
  const [channels, setChannels] = useState({
    chat: true,
    email: true,
    sms: true,
    voice: false,
  })

  return (
    <div className="p-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI Assistant</h1>
          <p className="text-sm text-gray-500 mt-1">Configure how your AI responds to customers</p>
        </div>
        <button className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors">
          <Save size={14} />
          Save Changes
        </button>
      </div>

      <div className="space-y-5">
        {/* Business Context */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 flex items-center justify-center">
              <Bot size={16} className="text-indigo-600" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-900">Business Context</h2>
              <p className="text-xs text-gray-400">Help the AI understand your business</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Business Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what your business does, your products/services, and key information customers often ask about..."
                rows={4}
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 placeholder-gray-400 resize-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Industry</label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 bg-white text-gray-700"
              >
                <option value="">Select your industry...</option>
                <option>E-commerce / Retail</option>
                <option>SaaS / Technology</option>
                <option>Healthcare</option>
                <option>Finance</option>
                <option>Education</option>
                <option>Real Estate</option>
                <option>Other</option>
              </select>
            </div>
          </div>
        </div>

        {/* Tone */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-sm font-bold text-gray-900 mb-1">Response Tone</h2>
          <p className="text-xs text-gray-400 mb-4">How should the AI communicate with customers?</p>
          <div className="grid grid-cols-3 gap-3">
            {[
              { key: 'professional', label: 'Professional', desc: 'Formal and business-like' },
              { key: 'friendly', label: 'Friendly', desc: 'Warm and approachable' },
              { key: 'casual', label: 'Casual', desc: 'Relaxed and conversational' },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setTone(t.key)}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  tone === t.key
                    ? 'border-indigo-500 bg-indigo-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <p className={`text-sm font-semibold ${tone === t.key ? 'text-indigo-600' : 'text-gray-700'}`}>{t.label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{t.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Allowed / Forbidden */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-sm font-bold text-gray-900 mb-1">Allowed Actions</h2>
            <p className="text-xs text-gray-400 mb-3">What can the AI help customers with?</p>
            <textarea
              value={allowedActions}
              onChange={(e) => setAllowedActions(e.target.value)}
              placeholder="e.g. Answer product questions, Check order status, Provide pricing info, Schedule appointments..."
              rows={5}
              className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 placeholder-gray-400 resize-none"
            />
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-sm font-bold text-gray-900 mb-1">Forbidden Actions</h2>
            <p className="text-xs text-gray-400 mb-3">What should the AI never do?</p>
            <textarea
              value={forbiddenActions}
              onChange={(e) => setForbiddenActions(e.target.value)}
              placeholder="e.g. Never promise refunds, Never share competitor pricing, Never make legal claims..."
              rows={5}
              className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 placeholder-gray-400 resize-none"
            />
          </div>
        </div>

        {/* Escalation */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-sm font-bold text-gray-900 mb-1">Escalation Rules</h2>
          <p className="text-xs text-gray-400 mb-3">When should the AI hand off to a human agent?</p>
          <textarea
            value={escalationRules}
            onChange={(e) => setEscalationRules(e.target.value)}
            placeholder="e.g. Escalate when customer is angry, when order value exceeds $500, when customer asks to speak to a human..."
            rows={3}
            className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 placeholder-gray-400 resize-none"
          />
        </div>

        {/* Channel Toggles */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-sm font-bold text-gray-900 mb-1">Active Channels</h2>
          <p className="text-xs text-gray-400 mb-4">Enable AI responses on specific channels</p>
          <div className="space-y-3">
            {[
              { key: 'chat', label: 'Live Chat', icon: MessageSquare, color: 'text-indigo-500' },
              { key: 'email', label: 'Email', icon: Mail, color: 'text-blue-500' },
              { key: 'sms', label: 'SMS', icon: MessageCircle, color: 'text-green-500' },
              { key: 'voice', label: 'Voice AI', icon: Phone, color: 'text-orange-500', badge: 'Usage-based' },
            ].map((channel) => (
              <div key={channel.key} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-3">
                  <channel.icon size={16} className={channel.color} />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{channel.label}</p>
                    {channel.badge && (
                      <span className="text-xs text-orange-500 font-medium">{channel.badge}</span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setChannels(prev => ({ ...prev, [channel.key]: !prev[channel.key as keyof typeof prev] }))}
                  className={`relative w-10 h-5.5 rounded-full transition-colors ${
                    channels[channel.key as keyof typeof channels] ? 'bg-indigo-600' : 'bg-gray-200'
                  }`}
                  style={{ height: '22px', width: '40px' }}
                >
                  <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                    channels[channel.key as keyof typeof channels] ? 'translate-x-5' : 'translate-x-0.5'
                  }`} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}