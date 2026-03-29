import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export interface AiSettings {
  business_description?: string
  industry?: string
  tone?: string
  allowed_actions?: string | string[]
  forbidden_actions?: string | string[]
  escalation_rules?: string
  channels_enabled?: Record<string, boolean>
}

function toStr(val: string | string[] | undefined): string {
  if (!val) return ''
  return Array.isArray(val) ? val.join(', ') : val
}

export function buildSystemPrompt(settings: AiSettings): string {
  const tone = settings.tone || 'professional'
  const toneDesc =
    tone === 'friendly' ? 'warm and approachable' :
    tone === 'casual'   ? 'relaxed and conversational' :
                          'professional and business-like'

  const allowed = toStr(settings.allowed_actions)
  const forbidden = toStr(settings.forbidden_actions)

  return [
    'You are a customer support AI assistant.',
    settings.business_description ? `About the business: ${settings.business_description}` : '',
    settings.industry             ? `Industry: ${settings.industry}` : '',
    `Tone: ${toneDesc}.`,
    allowed   ? `You can help with: ${allowed}` : '',
    forbidden ? `Never do the following: ${forbidden}` : '',
    settings.escalation_rules ? `Escalate to a human when: ${settings.escalation_rules}. Tell the customer you will connect them with a team member.` : '',
    'Keep responses to 1-2 sentences maximum. Be direct and clear. Do not use markdown, bullet points, or formatting.',
  ].filter(Boolean).join('\n')
}

export async function generateAiReply(
  settings: AiSettings,
  messages: { role: 'user' | 'assistant'; content: string }[]
): Promise<string> {
  const response = await anthropic.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 150,
    system: buildSystemPrompt(settings),
    messages,
  })
  const block = response.content[0]
  return block.type === 'text' ? block.text : ''
}
