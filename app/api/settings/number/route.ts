import twilio from 'twilio'
import { z } from 'zod'
import { appUrl, isDemo } from '@/lib/env'
import { authed, body, HttpError } from '@/lib/http'
import { logSync } from '@/lib/services/log'
import { db } from '@/lib/store'

/** Buys a phone number and points its SMS and voice webhooks here. Costs money in live mode. */
export const POST = authed(async ({ req, session }) => {
  const { areaCode } = await body(req, z.object({ areaCode: z.string().regex(/^\d{3}$/, 'Enter a 3 digit area code'), confirm: z.literal(true) }))
  const ws = session.workspace
  if (ws.phone_number) throw new HttpError(409, 'This workspace already has a number')
  let number = `+1${areaCode}5550100`
  if (!isDemo()) {
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) throw new HttpError(400, 'Add your Twilio keys first')
    const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
    try {
      const [found] = await client.availablePhoneNumbers('US').local.list({ areaCode: Number(areaCode), smsEnabled: true, voiceEnabled: true, limit: 1 })
      if (!found) throw new Error('No numbers available in that area code')
      const bought = await client.incomingPhoneNumbers.create({
        phoneNumber: found.phoneNumber,
        smsUrl: `${appUrl()}/api/webhooks/sms`,
        voiceUrl: `${appUrl()}/api/webhooks/voice`,
        statusCallback: `${appUrl()}/api/webhooks/voice/status`,
      })
      number = bought.phoneNumber
      await logSync(ws.id, 'twilio', 'number.buy', true, number)
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown error'
      await logSync(ws.id, 'twilio', 'number.buy', false, message)
      throw new HttpError(502, message)
    }
  }
  await db().update('workspaces', { id: ws.id }, { phone_number: number })
  return { number, simulated: isDemo() }
}, 'admin')
