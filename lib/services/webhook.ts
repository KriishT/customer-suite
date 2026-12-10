import 'server-only'
import { timingSafeEqual } from 'node:crypto'
import twilio from 'twilio'
import { appUrl, isDemo } from '../env'
import { HttpError } from '../http'
import { db, one } from '../store'
import type { Workspace } from '../types'

/** Reject anything that isn't signed by Twilio. Demo mode accepts unsigned test posts. */
export async function twilioForm(req: Request, path: string) {
  const params = Object.fromEntries([...(await req.formData())].map(([k, v]) => [k, String(v)]))
  if (!isDemo()) {
    const token = process.env.TWILIO_AUTH_TOKEN
    const signature = req.headers.get('x-twilio-signature') ?? ''
    if (!token || !twilio.validateRequest(token, signature, `${appUrl()}${path}`, params)) throw new HttpError(403, 'Bad signature')
  }
  return params
}

export function checkSecret(req: Request) {
  if (isDemo()) return
  const expected = Buffer.from(process.env.INBOUND_EMAIL_SECRET ?? '')
  const url = new URL(req.url)
  const given = Buffer.from(req.headers.get('x-webhook-secret') ?? url.searchParams.get('secret') ?? '')
  if (!expected.length || expected.length !== given.length || !timingSafeEqual(expected, given)) throw new HttpError(403, 'Bad secret')
}

/** Which workspace a number or address belongs to. */
export async function workspaceFor(where: Partial<Pick<Workspace, 'phone_number' | 'support_email'>>) {
  const found = (await db().list('workspaces', where))[0]
  if (found) return found
  const fallback = process.env.DEFAULT_WORKSPACE_ID || (isDemo() ? 'harbor-pine' : '')
  const ws = fallback ? await one('workspaces', { id: fallback }) : null
  if (!ws) throw new HttpError(404, 'No workspace for this message')
  return ws
}

export const twiml = (inner = '') =>
  new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${inner}</Response>`, { headers: { 'content-type': 'text/xml' } })
export const xml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
