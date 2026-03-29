'use client'

import { useState, useEffect } from 'react'
import { Bot, Save, MessageSquare, Mail, Phone, MessageCircle, CheckCircle, Zap } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function AIAssistantPage() {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [tone, setTone] = useState('professional')
  const [description, setDescription] = useState('')
  const [industry, setIndustry] = useState('')
  const [allowedActions, setAllowedActions] = useState('')
  const [forbiddenActions, setForbiddenActions] = useState('')
  const [escalationRules, setEscalationRules] = useState('')
  const [channels, setChannels] = useState({ chat: true, email: true, sms: true, voice: false })
  const [autoRespond, setAutoRespond] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: userData } = await supabase
        .from('users')
        .select('workspace_id')
        .eq('id', user.id)
        .single()

      if (!userData?.workspace_id) { setLoading(false); return }
      setWorkspaceId(userData.workspace_id)

      const res = await fetch(`/api/ai/settings?workspaceId=${userData.workspace_id}`)
      const { settings } = await res.json()

      if (settings) {
        setDescription(settings.business_description || '')
        setIndustry(settings.industry || '')
        setTone(settings.tone || 'professional')
        setAllowedActions(Array.isArray(settings.allowed_actions) ? settings.allowed_actions.join('\n') : settings.allowed_actions || '')
        setForbiddenActions(Array.isArray(settings.forbidden_actions) ? settings.forbidden_actions.join('\n') : settings.forbidden_actions || '')
        setEscalationRules(settings.escalation_rules || '')
        if (settings.channels_enabled) {
          const ch = settings.channels_enabled
          setChannels({
            chat: ch.chat ?? true,
            email: ch.email ?? true,
            sms: ch.sms ?? true,
            voice: ch.voice ?? false,
          })
          setAutoRespond(ch.auto_respond ?? false)
        }
      }
      setLoading(false)
    }
    load()
  }, [])

  async function handleSave() {
    if (!workspaceId) return
    setSaving(true)
    setSaved(false)
    setSaveError(null)
    try {
      const res = await fetch('/api/ai/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId,
          business_description: description,
          industry,
          tone,
          allowed_actions: allowedActions.split('\n').map(s => s.trim()).filter(Boolean),
          forbidden_actions: forbiddenActions.split('\n').map(s => s.trim()).filter(Boolean),
          escalation_rules: escalationRules,
          channels_enabled: { ...channels, auto_respond: autoRespond },
        }),
      })
      const json = await res.json()
      if (res.ok) {
        setSaved(true)
        setTimeout(() => setSaved(false), 3000)
      } else {
        setSaveError(json.error ?? 'Save failed')
      }
    } catch (e: any) {
      setSaveError(e.message ?? 'Network error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="animate-pulse space-y-5">
          {[1,2,3].map(i => <div key={i} className="bg-gray-100 rounded-2xl h-40" />)}
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI Assistant</h1>
          <p className="text-sm text-gray-500 mt-1">Configure how your AI responds to customers</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-60"
        >
          {saved ? <CheckCircle size={14} /> : <Save size={14} />}
          {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
        </button>
      </div>
      {saveError && (
        <div className="mb-4 px-4 py-2 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
          {saveError}
        </div>
      )}

      <div className="space-y-5">
        {/* Auto-respond toggle */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center">
                <Zap size={16} className="text-purple-600" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-gray-900">Auto-Respond</h2>
                <p className="text-xs text-gray-400">AI automatically replies to incoming customer messages</p>
              </div>
            </div>
            <button
              onClick={() => setAutoRespond(v => !v)}
              className={`relative rounded-full transition-colors`}
              style={{ width: '40px', height: '22px', backgroundColor: autoRespond ? '#6366f1' : '#e5e7eb' }}
            >
              <span
                className="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"
                style={{ transform: autoRespond ? 'translateX(20px)' : 'translateX(2px)' }}
              />
            </button>
          </div>
        </div>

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
                className={`p-4 rounded-xl border-2 text-left transition-all ${tone === t.key ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 hover:border-gray-300'}`}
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
              placeholder="e.g. Answer product questions, Check order status, Provide pricing info..."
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
              placeholder="e.g. Never promise refunds, Never share competitor pricing..."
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
            placeholder="e.g. Escalate when customer is angry, when order value exceeds $500..."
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
                    {channel.badge && <span className="text-xs text-orange-500 font-medium">{channel.badge}</span>}
                  </div>
                </div>
                <button
                  onClick={() => setChannels(prev => ({ ...prev, [channel.key]: !prev[channel.key as keyof typeof prev] }))}
                  className="relative rounded-full transition-colors"
                  style={{ width: '40px', height: '22px', backgroundColor: channels[channel.key as keyof typeof channels] ? '#6366f1' : '#e5e7eb' }}
                >
                  <span
                    className="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform"
                    style={{ transform: channels[channel.key as keyof typeof channels] ? 'translateX(20px)' : 'translateX(2px)' }}
                  />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
