'use client'

import { useState, useEffect, useRef, use } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Send } from 'lucide-react'

interface Message {
  id: string
  content: string
  sender_type: 'customer' | 'agent' | 'ai' | 'system'
  created_at: string
}

export default function ChatWidget({ params }: { params: Promise<{ workspaceId: string }> }) {  const { workspaceId } = use(params)

  const [step, setStep] = useState<'intro' | 'chat'>('intro')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()

  // Auto scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Realtime subscription — listens for new messages on this conversation
  // When agent replies from dashboard, it appears here instantly
  useEffect(() => {
    if (!conversationId) return

    const channel = supabase
      .channel(`messages:${conversationId}`)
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

    return () => {
      supabase.removeChannel(channel)
    }
  }, [conversationId])

  async function handleStart(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const res = await fetch('/api/chat/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId, email, name }),
      })

      const data = await res.json()

      if (data.conversationId) {
        setConversationId(data.conversationId)
        setStep('chat')

        // Send system message to mark chat start
        await fetch('/api/chat/message', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversationId: data.conversationId,
            workspaceId,
            content: `Chat started by ${name || email || 'Visitor'}`,
            senderType: 'system',
          }),
        })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!message.trim() || !conversationId) return

    setSending(true)
    const content = message.trim()
    setMessage('')

    try {
      await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId,
          workspaceId,
          content,
          senderType: 'customer',
        }),
      })
    } catch (err) {
      console.error(err)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex flex-col h-screen bg-white" style={{ fontFamily: 'system-ui, sans-serif' }}>
      {/* Header */}
      <div className="bg-indigo-600 px-4 py-4 flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
          <span className="text-white text-sm font-bold">S</span>
        </div>
        <div>
          <p className="text-white font-semibold text-sm">Support Chat</p>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-green-400 rounded-full" />
            <span className="text-indigo-200 text-xs">Online</span>
          </div>
        </div>
      </div>

      {/* Intro Step */}
      {step === 'intro' && (
        <div className="flex-1 flex flex-col justify-center px-5 py-6">
          <h2 className="text-lg font-bold text-gray-900 mb-1">Hi there 👋</h2>
          <p className="text-sm text-gray-500 mb-6">
            Fill in your details to start chatting with us.
          </p>
          <form onSubmit={handleStart} className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">
                Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-400 placeholder-gray-400"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-400 placeholder-gray-400"
              />
            </div>
            <button
              type="submit"
              disabled={loading || (!name && !email)}
              className="w-full py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors mt-2"
            >
              {loading ? 'Starting...' : 'Start Chat →'}
            </button>
          </form>
        </div>
      )}

      {/* Chat Step */}
      {step === 'chat' && (
        <>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {messages.length === 0 && (
              <div className="text-center py-8">
                <p className="text-xs text-gray-400">
                  Chat started. We'll reply shortly.
                </p>
              </div>
            )}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.sender_type === 'customer' ? 'justify-end' : 'justify-start'
                }`}
              >
                {msg.sender_type === 'system' ? (
                  <p className="text-xs text-gray-400 text-center w-full py-1">
                    {msg.content}
                  </p>
                ) : (
                  <div
                    className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm ${
                      msg.sender_type === 'customer'
                        ? 'bg-indigo-600 text-white rounded-tr-sm'
                        : 'bg-gray-100 text-gray-800 rounded-tl-sm'
                    }`}
                  >
                    {msg.content}
                  </div>
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSend}
            className="border-t border-gray-100 p-3 flex gap-2 shrink-0"
          >
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 px-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-400 placeholder-gray-400"
            />
            <button
              type="submit"
              disabled={sending || !message.trim()}
              className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center hover:bg-indigo-700 disabled:opacity-50 transition-colors shrink-0"
            >
              <Send size={15} className="text-white" />
            </button>
          </form>
        </>
      )}
    </div>
  )
}