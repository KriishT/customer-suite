import { authed, HttpError, limit } from '@/lib/http'
import { answer } from '@/lib/services/assistant'
import { thread } from '@/lib/services/inbox'
import { conversationIn } from '@/lib/services/lookup'
import { one } from '@/lib/store'

export const GET = authed(async ({ session, params }) => {
  limit(`suggest:${session.userId}`, 30)
  const workspace_id = session.workspace.id
  const conv = await conversationIn(workspace_id, params.id)
  const config = await one('ai_configs', { workspace_id })
  if (!config) throw new HttpError(404, 'Set up the assistant first')
  // A draft for a person to edit, so hand-off rules don't apply
  const draft = await answer({ ...config, handoff: { asks_human: false, money: false, missed_promise: false } }, await thread(workspace_id, conv.id))
  return draft.handoff ? { reply: null, source: null } : { reply: draft.reply, source: draft.source }
})
