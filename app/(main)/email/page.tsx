'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Mail, Upload, Search, Send, Users, Check, AlertCircle } from 'lucide-react'

interface Contact {
  id: string
  email: string
  full_name: string
  channel_source: string
  tags: string[]
  created_at: string
}

const sourceColors: Record<string, string> = {
  chat: 'bg-indigo-50 text-indigo-600',
  email: 'bg-blue-50 text-blue-600',
  sms: 'bg-green-50 text-green-600',
  voice: 'bg-orange-50 text-orange-600',
}

export default function EmailPage() {
  const [tab, setTab] = useState<'contacts' | 'send' | 'broadcast'>('contacts')
  const [contacts, setContacts] = useState<Contact[]>([])
  const [search, setSearch] = useState('')
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  // Send form
  const [toEmail, setToEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [sendStatus, setSendStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [sendError, setSendError] = useState('')

  // Broadcast form
  const [broadcastSubject, setBroadcastSubject] = useState('')
  const [broadcastBody, setBroadcastBody] = useState('')
  const [broadcastTag, setBroadcastTag] = useState('all')
  const [broadcasting, setBroadcasting] = useState(false)
  const [broadcastStatus, setBroadcastStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [broadcastResult, setBroadcastResult] = useState<{ sent: number; failed: number; total: number } | null>(null)

  const supabase = createClient()

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data } = await supabase
        .from('users')
        .select('workspace_id')
        .eq('id', user.id)
        .single()

      if (data?.workspace_id) {
        setWorkspaceId(data.workspace_id)
        fetchContacts(data.workspace_id)
      }
    }
    init()
  }, [])

  async function fetchContacts(wsId: string) {
    setLoading(true)
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('workspace_id', wsId)
      .order('created_at', { ascending: false })

    if (!error && data) setContacts(data)
    setLoading(false)
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!toEmail || !subject || !body || !workspaceId) return

    setSending(true)
    setSendStatus('idle')
    setSendError('')

    try {
      const res = await fetch('/api/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: toEmail,
          subject,
          body,
          workspaceId,
        }),
      })

      const data = await res.json()

      if (data.success) {
        setSendStatus('success')
        setToEmail('')
        setSubject('')
        setBody('')
      } else {
        setSendStatus('error')
        setSendError(data.error || 'Failed to send email')
      }
    } catch (err) {
      setSendStatus('error')
      setSendError('Server error')
    } finally {
      setSending(false)
    }
  }

  async function handleBroadcast(e: React.FormEvent) {
    e.preventDefault()
    if (!broadcastSubject || !broadcastBody || !workspaceId) return

    setBroadcasting(true)
    setBroadcastStatus('idle')
    setBroadcastResult(null)

    try {
      const res = await fetch('/api/email/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: broadcastSubject,
          body: broadcastBody,
          workspaceId,
          tag: broadcastTag,
        }),
      })

      const data = await res.json()

      if (data.success) {
        setBroadcastStatus('success')
        setBroadcastResult(data)
        setBroadcastSubject('')
        setBroadcastBody('')
      } else {
        setBroadcastStatus('error')
      }
    } catch (err) {
      setBroadcastStatus('error')
    } finally {
      setBroadcasting(false)
    }
  }

  const filtered = contacts.filter(c =>
    (c.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.email || '').toLowerCase().includes(search.toLowerCase())
  )

  const allTags = Array.from(new Set(contacts.flatMap(c => c.tags || [])))

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Email</h1>
          <p className="text-sm text-gray-500 mt-1">Manage contacts and send emails</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition-colors">
            <Upload size={14} />
            Import CSV
          </button>
          <button
            onClick={() => setTab('send')}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors"
          >
            <Mail size={14} />
            New Email
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-xl w-fit">
        {([
          { key: 'contacts', label: 'Contacts', icon: Users },
          { key: 'send', label: 'Send Email', icon: Send },
          { key: 'broadcast', label: 'Broadcast', icon: Mail },
        ] as { key: 'contacts' | 'send' | 'broadcast'; label: string; icon: any }[]).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === t.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <t.icon size={14} />
            {t.label}
          </button>
        ))}
      </div>

      {/* Contacts Tab */}
      {tab === 'contacts' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <div className="relative w-64">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search contacts..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-indigo-300"
              />
            </div>
            <span className="text-xs text-gray-500">{filtered.length} contacts</span>
          </div>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-xs text-gray-400">Loading contacts...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Users size={24} className="text-gray-300 mb-2" />
              <p className="text-sm font-medium text-gray-500">No contacts yet</p>
              <p className="text-xs text-gray-400 mt-1">Contacts are auto-captured from chat conversations</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Name</th>
                  <th className="text-left text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Email</th>
                  <th className="text-left text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Source</th>
                  <th className="text-left text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Tags</th>
                  <th className="text-left text-xs font-bold text-gray-400 uppercase tracking-wider px-5 py-3">Added</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((contact) => (
                  <tr key={contact.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center">
                          <span className="text-indigo-600 text-xs font-bold">
                            {(contact.full_name || contact.email || 'V')[0].toUpperCase()}
                          </span>
                        </div>
                        <span className="text-sm font-medium text-gray-900">
                          {contact.full_name || 'Visitor'}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-sm text-gray-500">{contact.email}</td>
                    <td className="px-5 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-md font-medium ${sourceColors[contact.channel_source] || 'bg-gray-100 text-gray-600'}`}>
                        {contact.channel_source}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex gap-1">
                        {(contact.tags || []).map((tag) => (
                          <span key={tag} className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-md font-medium">
                            {tag}
                          </span>
                        ))}
                        {(!contact.tags || contact.tags.length === 0) && (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs text-gray-400">
                      {new Date(contact.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => {
                          setToEmail(contact.email)
                          setTab('send')
                        }}
                        className="text-xs text-indigo-600 hover:text-indigo-700 font-medium"
                      >
                        Email
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Send Email Tab */}
      {tab === 'send' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-sm font-bold text-gray-900 mb-5">One-to-One Email</h2>

            {sendStatus === 'success' && (
              <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-100 rounded-xl mb-4">
                <Check size={14} className="text-green-500" />
                <p className="text-sm text-green-700 font-medium">Email sent successfully!</p>
              </div>
            )}

            {sendStatus === 'error' && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl mb-4">
                <AlertCircle size={14} className="text-red-500" />
                <p className="text-sm text-red-700">{sendError}</p>
              </div>
            )}

            <form onSubmit={handleSend} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">To</label>
                <input
                  type="email"
                  value={toEmail}
                  onChange={(e) => setToEmail(e.target.value)}
                  placeholder="customer@example.com"
                  required
                  className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 placeholder-gray-400"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Subject</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Email subject..."
                  required
                  className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 placeholder-gray-400"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Message</label>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write your message..."
                  rows={6}
                  required
                  className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 placeholder-gray-400 resize-none"
                />
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-gray-400">$0.001 per email</span>
                <button
                  type="submit"
                  disabled={sending}
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  <Send size={13} />
                  {sending ? 'Sending...' : 'Send Email'}
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-sm font-bold text-gray-900 mb-2">Quick Send from Contacts</h2>
            <p className="text-xs text-gray-400 mb-4">Click Email next to any contact to pre-fill the form</p>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {contacts.slice(0, 8).map((contact) => (
                <div key={contact.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center">
                      <span className="text-indigo-600 text-xs font-bold">
                        {(contact.full_name || contact.email || 'V')[0].toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-900">{contact.full_name || 'Visitor'}</p>
                      <p className="text-xs text-gray-400">{contact.email}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setToEmail(contact.email)
                    }}
                    className="text-xs text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    Use
                  </button>
                </div>
              ))}
              {contacts.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-4">No contacts yet</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Broadcast Tab */}
      {tab === 'broadcast' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-sm font-bold text-gray-900 mb-1">Broadcast Email</h2>
            <p className="text-xs text-gray-400 mb-5">Send to multiple contacts filtered by tag</p>

            {broadcastStatus === 'success' && broadcastResult && (
              <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-100 rounded-xl mb-4">
                <Check size={14} className="text-green-500" />
                <p className="text-sm text-green-700 font-medium">
                  Sent to {broadcastResult.sent} of {broadcastResult.total} contacts
                  {broadcastResult.failed > 0 && ` (${broadcastResult.failed} failed)`}
                </p>
              </div>
            )}

            {broadcastStatus === 'error' && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl mb-4">
                <AlertCircle size={14} className="text-red-500" />
                <p className="text-sm text-red-700">Failed to send broadcast</p>
              </div>
            )}

            <form onSubmit={handleBroadcast} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Send To</label>
                <select
                  value={broadcastTag}
                  onChange={(e) => setBroadcastTag(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 bg-white text-gray-700"
                >
                  <option value="all">All contacts ({contacts.length})</option>
                  {allTags.map((tag) => (
                    <option key={tag} value={tag}>Tag: {tag}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Subject</label>
                <input
                  type="text"
                  value={broadcastSubject}
                  onChange={(e) => setBroadcastSubject(e.target.value)}
                  placeholder="Broadcast subject..."
                  required
                  className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 placeholder-gray-400"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Message</label>
                <textarea
                  value={broadcastBody}
                  onChange={(e) => setBroadcastBody(e.target.value)}
                  placeholder="Write your broadcast message..."
                  rows={6}
                  required
                  className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 placeholder-gray-400 resize-none"
                />
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-gray-400">$0.001 per recipient</span>
                <button
                  type="submit"
                  disabled={broadcasting}
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  <Send size={13} />
                  {broadcasting ? 'Sending...' : 'Send Broadcast'}
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-sm font-bold text-gray-900 mb-2">Recipients Preview</h2>
            <p className="text-xs text-gray-400 mb-4">
              {broadcastTag === 'all'
                ? `All ${contacts.length} contacts will receive this email`
                : `Contacts tagged "${broadcastTag}" will receive this email`}
            </p>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {contacts
                .filter(c => broadcastTag === 'all' || (c.tags || []).includes(broadcastTag))
                .filter(c => c.email)
                .map((contact) => (
                  <div key={contact.id} className="flex items-center gap-2 py-2 border-b border-gray-50 last:border-0">
                    <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center">
                      <span className="text-indigo-600 text-xs font-bold">
                        {(contact.full_name || contact.email || 'V')[0].toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-900">{contact.full_name || 'Visitor'}</p>
                      <p className="text-xs text-gray-400">{contact.email}</p>
                    </div>
                  </div>
                ))}
              {contacts.filter(c => broadcastTag === 'all' || (c.tags || []).includes(broadcastTag)).length === 0 && (
                <p className="text-xs text-gray-400 text-center py-4">No contacts match this filter</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}