'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  MessageSquare, Mail, Phone, MessageCircle,
  Search, Clock, CheckCircle, Circle,
  Tag, UserCircle, Send, Sparkles
} from 'lucide-react'

interface Contact {
  id: string
  email: string
  full_name: string
  phone: string
  channel_source: string
}

interface Conversation {
  id: string
  channel: string
  status: string
  tags: string[]
  last_message_at: string
  created_at: string
  contact: Contact | null
  last_message?: string
  assigned_to: string | null
}

interface Message {
  id: string
  content: string
  sender_type: 'customer' | 'agent' | 'ai' | 'system'
  created_at: string
}

interface TeamMember {
  id: string
  full_name: string | null
  email: string
}

const channelIcon: Record<string, React.ReactNode> = {
  chat: <MessageSquare size={12} />,
  email: <Mail size={12} />,
  sms: <MessageCircle size={12} />,
  voice: <Phone size={12} />,
}

const channelColor: Record<string, string> = {
  chat: 'bg-indigo-50 text-indigo-500',
  email: 'bg-blue-50 text-blue-500',
  sms: 'bg-green-50 text-green-500',
  voice: 'bg-orange-50 text-orange-500',
}

const statusConfig: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
  open: { icon: <Circle size={10} />, color: 'text-green-500', label: 'Open' },
  pending: { icon: <Clock size={10} />, color: 'text-yellow-500', label: 'Pending' },
  closed: { icon: <CheckCircle size={10} />, color: 'text-gray-400', label: 'Closed' },
}

const tagColors = [
  'bg-indigo-50 text-indigo-600',
  'bg-green-50 text-green-600',
  'bg-orange-50 text-orange-600',
  'bg-pink-50 text-pink-600',
  'bg-blue-50 text-blue-600',
]

type FilterType = 'all' | 'open' | 'pending' | 'closed'

export default function InboxPage() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selected, setSelected] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [reply, setReply] = useState('')
  const [filter, setFilter] = useState<FilterType>('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [suggesting, setSuggesting] = useState(false)
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [assignLoading, setAssignLoading] = useState(false)
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [passwordDone, setPasswordDone] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()

  useEffect(() => {
    if (sessionStorage.getItem('needs_password_setup') === '1') {
      setShowPasswordModal(true)
    }
  }, [])

  async function handleSetPassword(e: React.FormEvent) {
    e.preventDefault()
    setPasswordError('')
    if (newPassword.length < 8) { setPasswordError('Minimum 8 characters'); return }
    if (newPassword !== confirmPassword) { setPasswordError('Passwords do not match'); return }
    setPasswordLoading(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) { setPasswordError(error.message); setPasswordLoading(false); return }
    sessionStorage.removeItem('needs_password_setup')
    setPasswordDone(true)
    setTimeout(() => setShowPasswordModal(false), 1500)
    setPasswordLoading(false)
  }

  // Auto scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Get current user's workspace
  useEffect(() => {
    async function getWorkspace() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data } = await supabase
        .from('users')
        .select('workspace_id')
        .eq('id', user.id)
        .single()

      if (data?.workspace_id) {
        setWorkspaceId(data.workspace_id)

        // Fetch team members for assignment dropdown
        const res = await fetch(`/api/team/members?workspaceId=${data.workspace_id}`)
        const json = await res.json()
        if (json.members) setTeamMembers(json.members)
      }
    }
    getWorkspace()
  }, [])

  // Fetch conversations when workspace is loaded
  useEffect(() => {
    if (!workspaceId) return
    fetchConversations()
    subscribeToConversations()
  }, [workspaceId])

  // Fetch messages when conversation is selected
  useEffect(() => {
    if (!selected) return
    fetchMessages(selected.id)
    subscribeToMessages(selected.id)
  }, [selected?.id])

  async function fetchConversations() {
    setLoading(true)
    const { data, error } = await supabase
      .from('conversations')
      .select(`
        *,
        assigned_to,
        contact:contacts(*)
      `)
      .eq('workspace_id', workspaceId)
      .order('last_message_at', { ascending: false })

    if (error) {
      console.error('Error fetching conversations:', error)
    } else {
      // Get last message for each conversation
      const convsWithLastMessage = await Promise.all(
        (data || []).map(async (conv) => {
          const { data: lastMsg } = await supabase
            .from('messages')
            .select('content')
            .eq('conversation_id', conv.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .single()

          return {
            ...conv,
            last_message: lastMsg?.content || 'No messages yet',
          }
        })
      )
      setConversations(convsWithLastMessage)
      if (convsWithLastMessage.length > 0 && !selected) {
        setSelected(convsWithLastMessage[0])
      }
    }
    setLoading(false)
  }

  async function fetchMessages(conversationId: string) {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })

    if (!error && data) {
      setMessages(data)
    }
  }

  function subscribeToConversations() {
    const channel = supabase
      .channel('conversations-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `workspace_id=eq.${workspaceId}`,
        },
        () => {
          fetchConversations()
        }
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }

  function subscribeToMessages(conversationId: string) {
    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const newMsg = payload.new as Message
          setMessages((prev) => {
            if (prev.find((m) => m.id === newMsg.id)) return prev
            return [...prev, newMsg]
          })
        }
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }

  async function handleReply(e?: React.SyntheticEvent) {
  e?.preventDefault()
  if (!reply.trim() || !selected || !workspaceId) return

  setSending(true)
  const content = reply.trim()
  setReply('')

  try {
    if (selected.channel === 'sms') {
      // Send via Twilio SMS
      await fetch('/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: selected.contact?.phone,
          body: content,
          workspaceId,
          conversationId: selected.id,
        }),
      })
    } else {
      // Send via chat
      await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: selected.id,
          workspaceId,
          content,
          senderType: 'agent',
        }),
      })
    }
  } catch (err) {
    console.error(err)
  } finally {
    setSending(false)
  }
}

  async function handleAiSuggest() {
    if (!selected || !workspaceId) return
    setSuggesting(true)
    try {
      const res = await fetch('/api/ai/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: selected.id, workspaceId }),
      })
      const data = await res.json()
      if (data.suggestion) setReply(data.suggestion)
    } catch (err) {
      console.error('AI suggest error:', err)
    } finally {
      setSuggesting(false)
    }
  }

  async function updateStatus(status: string) {
    if (!selected) return
    await supabase
      .from('conversations')
      .update({ status })
      .eq('id', selected.id)

    setSelected({ ...selected, status })
    setConversations(prev =>
      prev.map(c => c.id === selected.id ? { ...c, status } : c)
    )
  }

  async function handleAssign(userId: string | null) {
    if (!selected) return
    setAssignLoading(true)
    await supabase
      .from('conversations')
      .update({ assigned_to: userId })
      .eq('id', selected.id)

    const updated = { ...selected, assigned_to: userId }
    setSelected(updated)
    setConversations(prev =>
      prev.map(c => c.id === selected.id ? { ...c, assigned_to: userId } : c)
    )
    setAssignLoading(false)
  }

  const filtered = conversations.filter((c) => {
    const matchesFilter = filter === 'all' || c.status === filter
    const name = c.contact?.full_name || 'Visitor'
    const matchesSearch = name.toLowerCase().includes(search.toLowerCase())
    return matchesFilter && matchesSearch
  })

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const mins = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`
    if (hours < 24) return `${hours}h ago`
    return `${days}d ago`
  }

  const getAssigneeName = (userId: string | null) => {
    if (!userId) return 'Unassigned'
    const member = teamMembers.find(m => m.id === userId)
    return member ? (member.full_name || member.email) : 'Unassigned'
  }

  return (
    <div className="flex h-full overflow-hidden">

      {/* ── Column 1: Conversation List ── */}
      <div className="w-72 bg-white border-r border-gray-100 flex flex-col shrink-0">
        <div className="px-4 pt-5 pb-3 border-b border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-base font-bold text-gray-900">Inbox</h1>
            <span className="text-xs font-semibold bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full">
              {conversations.filter(c => c.status === 'open').length} open
            </span>
          </div>
          <div className="relative mb-3">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-indigo-300 placeholder-gray-400"
            />
          </div>
          <div className="flex gap-1">
            {(['all', 'open', 'pending', 'closed'] as FilterType[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex-1 text-xs py-1.5 rounded-lg font-medium capitalize transition-colors ${
                  filter === f ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-xs text-gray-400">Loading...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center px-4">
              <MessageSquare size={24} className="text-gray-300 mb-2" />
              <p className="text-xs text-gray-400">No conversations yet</p>
            </div>
          ) : (
            filtered.map((conv) => (
              <button
                key={conv.id}
                onClick={() => setSelected(conv)}
                className={`w-full text-left px-4 py-3.5 border-b border-gray-50 hover:bg-gray-50 transition-colors relative ${
                  selected?.id === conv.id ? 'bg-indigo-50 border-l-2 border-l-indigo-500' : ''
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className={`p-1 rounded-md ${channelColor[conv.channel]}`}>
                    {channelIcon[conv.channel]}
                  </span>
                  <span className="text-sm font-semibold text-gray-900 truncate">
                    {conv.contact?.full_name || 'Visitor'}
                  </span>
                  <span className="text-xs text-gray-400 ml-auto shrink-0">
                    {formatTime(conv.last_message_at)}
                  </span>
                </div>
                <p className="text-xs text-gray-500 truncate mb-2 pl-7">
                  {conv.last_message}
                </p>
                <div className="flex items-center gap-1 pl-7">
                  {(conv.tags || []).map((tag, i) => (
                    <span key={tag} className={`text-xs px-1.5 py-0.5 rounded-md font-medium ${tagColors[i % tagColors.length]}`}>
                      {tag}
                    </span>
                  ))}
                  <span className={`ml-auto flex items-center gap-1 text-xs font-medium ${statusConfig[conv.status]?.color}`}>
                    {statusConfig[conv.status]?.icon}
                    {statusConfig[conv.status]?.label}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* ── Column 2: Message Thread ── */}
      {selected ? (
        <div className="flex-1 flex flex-col min-w-0 bg-gray-50">
          <div className="h-14 bg-white border-b border-gray-100 px-5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                <span className="text-indigo-600 text-sm font-bold">
                  {(selected.contact?.full_name || 'V')[0]}
                </span>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {selected.contact?.full_name || 'Visitor'}
                </p>
                <p className="text-xs text-gray-400">{selected.contact?.email || 'No email'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={selected.status}
                onChange={(e) => updateStatus(e.target.value)}
                className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 text-gray-600 bg-white focus:outline-none focus:border-indigo-300"
              >
                <option value="open">Open</option>
                <option value="pending">Pending</option>
                <option value="closed">Closed</option>
              </select>
              <span className={`flex items-center gap-1 text-xs px-2 py-1 rounded-lg font-medium ${channelColor[selected.channel]}`}>
                {channelIcon[selected.channel]}
                {selected.channel}
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.sender_type !== 'customer' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender_type === 'system' ? (
                  <p className="text-xs text-gray-400 text-center w-full py-1">{msg.content}</p>
                ) : (
                  <>
                    {msg.sender_type === 'customer' && (
                      <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center shrink-0 mt-1">
                        <span className="text-xs text-gray-600 font-semibold">
                          {(selected.contact?.full_name || 'V')[0]}
                        </span>
                      </div>
                    )}
                    <div className="max-w-sm">
                      <div className={`px-4 py-2.5 rounded-2xl text-sm ${
                        msg.sender_type === 'customer'
                          ? 'bg-white border border-gray-200 text-gray-800 rounded-tl-sm'
                          : msg.sender_type === 'ai'
                          ? 'bg-indigo-600 text-white rounded-tr-sm'
                          : 'bg-gray-800 text-white rounded-tr-sm'
                      }`}>
                        {msg.content}
                      </div>
                      <div className={`flex items-center gap-1 mt-1 ${msg.sender_type !== 'customer' ? 'justify-end' : ''}`}>
                        {msg.sender_type === 'ai' && (
                          <span className="text-xs text-indigo-400 font-semibold flex items-center gap-0.5">
                            <Sparkles size={10} /> AI
                          </span>
                        )}
                        {msg.sender_type === 'agent' && (
                          <span className="text-xs text-gray-400 font-semibold">Agent</span>
                        )}
                        <span className="text-xs text-gray-400">
                          {msg.sender_type !== 'customer' ? '· ' : ''}
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="bg-white border-t border-gray-100 p-4 shrink-0">
            <div className="border border-gray-200 rounded-xl overflow-hidden focus-within:border-indigo-300 transition-colors">
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder={`Reply to ${selected.contact?.full_name || 'Visitor'}...`}
                rows={3}
                className="w-full px-4 py-3 text-sm text-gray-800 resize-none focus:outline-none placeholder-gray-400 bg-white"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleReply(e)
                  }
                }}
              />
              <div className="flex items-center justify-between px-3 py-2 bg-gray-50 border-t border-gray-100">
                <button
                  onClick={handleAiSuggest}
                  disabled={suggesting || !selected}
                  className="flex items-center gap-1.5 text-xs text-indigo-600 font-semibold hover:text-indigo-700 transition-colors px-2 py-1 rounded-lg hover:bg-indigo-50 disabled:opacity-50"
                >
                  <Sparkles size={12} className={suggesting ? 'animate-pulse' : ''} />
                  {suggesting ? 'Thinking...' : 'AI Suggest'}
                </button>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">{reply.length} chars</span>
                  <button
                    onClick={handleReply}
                    disabled={sending || !reply.trim()}
                    className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
                  >
                    <Send size={12} />
                    Send
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <MessageSquare size={32} className="text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-gray-500">Select a conversation</p>
            <p className="text-xs text-gray-400 mt-1">Choose from the list to start replying</p>
          </div>
        </div>
      )}

      {/* ── Column 3: Customer Profile ── */}
      {selected && (
        <div className="w-60 bg-white border-l border-gray-100 flex flex-col shrink-0 overflow-y-auto">
          <div className="p-5 border-b border-gray-100 text-center">
            <div className="w-14 h-14 rounded-full bg-indigo-100 flex items-center justify-center mx-auto mb-3">
              <span className="text-indigo-600 text-xl font-bold">
                {(selected.contact?.full_name || 'V')[0]}
              </span>
            </div>
            <h3 className="font-bold text-gray-900 text-sm">
              {selected.contact?.full_name || 'Visitor'}
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              {selected.contact?.email || 'No email captured'}
            </p>
          </div>

          <div className="p-4 space-y-5">
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Conversation</p>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">Channel</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded-md flex items-center gap-1 font-medium ${channelColor[selected.channel]}`}>
                    {channelIcon[selected.channel]}
                    {selected.channel}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">Status</span>
                  <span className={`text-xs flex items-center gap-1 font-medium ${statusConfig[selected.status]?.color}`}>
                    {statusConfig[selected.status]?.icon}
                    {statusConfig[selected.status]?.label}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs text-gray-500 shrink-0 mt-1">Assigned To</span>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-xs text-gray-700 font-medium text-right">
                      {getAssigneeName(selected.assigned_to)}
                    </span>
                    <select
                      value={selected.assigned_to ?? ''}
                      onChange={(e) => handleAssign(e.target.value || null)}
                      disabled={assignLoading}
                      className="text-xs border border-gray-200 rounded-lg px-1.5 py-1 bg-white focus:outline-none focus:border-indigo-300 disabled:opacity-50 max-w-[110px]"
                    >
                      <option value="">Unassigned</option>
                      {teamMembers.map(member => (
                        <option key={member.id} value={member.id}>
                          {member.full_name || member.email}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Tags</p>
              <div className="flex flex-wrap gap-1">
                {(selected.tags || []).length > 0
                  ? selected.tags.map((tag, i) => (
                      <span key={tag} className={`text-xs px-2 py-0.5 rounded-full font-medium ${tagColors[i % tagColors.length]}`}>
                        {tag}
                      </span>
                    ))
                  : <span className="text-xs text-gray-400">No tags</span>
                }
                <button className="text-xs px-2 py-0.5 border border-dashed border-gray-300 text-gray-400 rounded-full hover:border-indigo-400 hover:text-indigo-500 transition-colors flex items-center gap-0.5">
                  <Tag size={9} /> Add
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Quick Actions</p>
              <div className="space-y-1.5">
                <button className="w-full flex items-center gap-2 text-xs px-3 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-colors">
                  <Mail size={12} className="text-gray-400" />
                  Send Email
                </button>
                <button className="w-full flex items-center gap-2 text-xs px-3 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-colors">
                  <UserCircle size={12} className="text-gray-400" />
                  View History
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Password setup modal for invited users */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md mx-4">
            {passwordDone ? (
              <div className="text-center py-4">
                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
                  <span className="text-green-600 text-xl">✓</span>
                </div>
                <p className="font-semibold text-gray-900">Password set!</p>
                <p className="text-sm text-gray-500 mt-1">You're all set. Use it to log in next time.</p>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <h2 className="text-lg font-bold text-gray-900">Set your password</h2>
                  <p className="text-sm text-gray-500 mt-1">Choose a password to log in next time</p>
                </div>
                <form onSubmit={handleSetPassword} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Password</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 placeholder-gray-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Confirm Password</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-300 placeholder-gray-400"
                    />
                  </div>
                  {passwordError && <p className="text-xs text-red-500">{passwordError}</p>}
                  <button
                    type="submit"
                    disabled={passwordLoading}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl transition-colors"
                  >
                    {passwordLoading ? 'Saving...' : 'Set Password & Continue'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
