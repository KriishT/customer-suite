import 'server-only'
import { Resend } from 'resend'
import twilio from 'twilio'
import { canEmail, canSms } from '../env'
import type { Workspace } from '../types'
import { logSync } from './log'

export type Delivery = 'sent' | 'failed' | 'simulated'

const from = (ws: Workspace) => `${ws.name.replace(/[<>"]/g, '')} <${process.env.EMAIL_FROM || ws.support_email}>`

async function retry<T>(fn: () => Promise<T>, times = 3): Promise<T> {
  for (let i = 1; ; i++) {
    try { return await fn() } catch (e) {
      if (i >= times) throw e
      await new Promise((r) => setTimeout(r, 300 * 2 ** i))
    }
  }
}

export async function sendEmail(ws: Workspace, to: string, subject: string, text: string, html?: string): Promise<{ delivery: Delivery; error?: string }> {
  if (!canEmail()) return { delivery: 'simulated' }
  try {
    await retry(async () => {
      const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({ from: from(ws), to, subject, text, html, replyTo: ws.support_email })
      if (error) throw new Error(error.message)
    })
    await logSync(ws.id, 'resend', 'email.send', true)
    return { delivery: 'sent' }
  } catch (e) {
    const error = e instanceof Error ? e.message : 'Unknown error'
    await logSync(ws.id, 'resend', 'email.send', false, error)
    return { delivery: 'failed', error }
  }
}

export async function sendSms(ws: Workspace, to: string, text: string): Promise<{ delivery: Delivery; error?: string }> {
  if (!canSms()) return { delivery: 'simulated' }
  try {
    const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
    // Not retried: a timed-out request may still have been delivered.
    await client.messages.create({ to, from: ws.phone_number || process.env.TWILIO_PHONE_NUMBER, body: text })
    await logSync(ws.id, 'twilio', 'sms.send', true)
    return { delivery: 'sent' }
  } catch (e) {
    const error = e instanceof Error ? e.message : 'Unknown error'
    await logSync(ws.id, 'twilio', 'sms.send', false, error)
    return { delivery: 'failed', error }
  }
}
