import 'server-only'
import Anthropic from '@anthropic-ai/sdk'
import { hasAi } from '../env'
import type { AiConfig, Message } from '../types'
import { logSync, logUsage } from './log'

export interface Answer { reply: string | null; handoff: string | null; source: string | null; engine: 'claude' | 'policies' }

const HANDOFF_REPLY = 'I have passed this to a teammate who can help. They will reply here.'

/** Fixed rules run before any model, so they cannot be talked around. */
export function handoffReason(config: AiConfig, text: string): string | null {
  const t = text.toLowerCase()
  if (config.handoff.asks_human && /\b(human|real person|agent|someone|representative|manager)\b/.test(t)) return 'The customer asked for a person'
  if (config.handoff.money && /\b(refund|charged|charge|dispute|double billed|money back)\b/.test(t)) return 'Refund or charge dispute'
  if (config.handoff.missed_promise && /(meant to arrive|has not arrived|hasn't arrived|still waiting|is late|was due|damaged|broken)/.test(t)) return 'Something went wrong with an order'
  return null
}

const STOP = new Set('the a an and or to of is are do you i my can it in on for with how what we your this that be if'.split(' '))
const words = (s: string) => s.toLowerCase().match(/[a-z0-9$]+/g)?.filter((w) => !STOP.has(w)).map((w) => w.replace(/(ing|ed|s)$/, '')) ?? []

/** Used when no model key is set: quote the policy line that best matches the question. */
export function answerFromPolicies(config: AiConfig, question: string): { line: string; score: number } | null {
  const q = new Set(words(question))
  const ranked = config.policies.split('\n').map((line) => ({ line: line.trim(), score: words(line).filter((w) => q.has(w)).length })).filter((r) => r.line)
  ranked.sort((a, b) => b.score - a.score)
  return ranked[0]?.score ? ranked[0] : null
}

export async function answer(config: AiConfig, history: Pick<Message, 'sender' | 'body'>[]): Promise<Answer> {
  const turns = history.filter((m) => m.sender !== 'note' && m.sender !== 'system')
  const question = [...turns].reverse().find((m) => m.sender === 'customer')?.body ?? ''
  const rule = handoffReason(config, question)
  if (rule) return { reply: HANDOFF_REPLY, handoff: rule, source: null, engine: 'policies' }

  if (hasAi()) {
    try {
      const messages = turns.slice(-10).map((m) => ({ role: m.sender === 'customer' ? ('user' as const) : ('assistant' as const), content: m.body }))
      while (messages[0]?.role === 'assistant') messages.shift()
      const res = await new Anthropic().messages.create({
        model: process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001',
        max_tokens: 250,
        system: [
          'You answer customer support messages for the business below.',
          `Business: ${config.business}`,
          `Policies:\n${config.policies}`,
          `Tone: ${config.tone}`,
          config.rules ? `Rules you must follow:\n${config.rules}` : '',
          'Use only these facts. Never invent order details, dates or promises. Reply in one to three plain sentences.',
          'If the facts do not answer the question, reply with exactly HANDOFF.',
        ].join('\n\n'),
        messages: messages.length ? messages : [{ role: 'user', content: question }],
      })
      const text = res.content.find((b) => b.type === 'text')?.text.trim() ?? ''
      await logUsage(config.workspace_id, 'ai_reply')
      if (!text || text.includes('HANDOFF')) return { reply: HANDOFF_REPLY, handoff: 'Not covered by your policies', source: null, engine: 'claude' }
      return { reply: text, handoff: null, source: 'Business description and policies', engine: 'claude' }
    } catch (e) {
      await logSync(config.workspace_id, 'anthropic', 'messages.create', false, e instanceof Error ? e.message : null)
    }
  }
  const hit = answerFromPolicies(config, question)
  if (!hit) return { reply: HANDOFF_REPLY, handoff: 'Not covered by your policies', source: null, engine: 'policies' }
  return { reply: hit.line, handoff: null, source: hit.line, engine: 'policies' }
}
