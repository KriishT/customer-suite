import { open } from '@/lib/http'
import { logSync, logUsage } from '@/lib/services/log'
import { twilioForm, twiml, workspaceFor } from '@/lib/services/webhook'
import { one } from '@/lib/store'

export const POST = open(async ({ req }) => {
  const p = await twilioForm(req, '/api/webhooks/voice/status')
  if (p.CallStatus !== 'completed') return twiml()
  const ws = await workspaceFor({ phone_number: p.To })
  if (await one('api_sync_logs', { workspace_id: ws.id, event: `call:${p.CallSid}` })) return twiml()
  await logSync(ws.id, 'twilio', `call:${p.CallSid}`, true)
  await logUsage(ws.id, 'voice_minute', Math.max(1, Math.ceil(Number(p.CallDuration ?? 0) / 60)))
  return twiml()
})
