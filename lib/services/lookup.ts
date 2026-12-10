import 'server-only'
import { HttpError } from '../http'
import { one } from '../store'

export async function conversationIn(workspace_id: string, id: string) {
  const conv = await one('conversations', { id, workspace_id })
  if (!conv) throw new HttpError(404, 'Conversation not found')
  return conv
}
