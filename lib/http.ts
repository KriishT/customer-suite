import 'server-only'
import { NextResponse } from 'next/server'
import { ZodError, type ZodType } from 'zod'
import { getSession, type Session } from './session'

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

function sameOrigin(req: Request) {
  const origin = req.headers.get('origin')
  if (!origin) return true
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  return new URL(origin).host === host
}

async function run(fn: () => Promise<unknown>) {
  try {
    const out = await fn()
    return out instanceof Response ? out : NextResponse.json(out ?? { ok: true })
  } catch (e) {
    if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status })
    if (e instanceof ZodError) return NextResponse.json({ error: e.issues[0]?.message ?? 'Invalid input' }, { status: 400 })
    console.error(e)
    return NextResponse.json({ error: 'Something went wrong on our side. Try again.' }, { status: 500 })
  }
}

type Ctx = { params: Promise<Record<string, string>> }

/** A route that needs a signed-in member. Pass 'admin' to restrict it. */
export function authed(
  fn: (args: { req: Request; session: Session; params: Record<string, string> }) => Promise<unknown>,
  role?: 'admin',
) {
  return (req: Request, ctx: Ctx) =>
    run(async () => {
      if (req.method !== 'GET' && !sameOrigin(req)) throw new HttpError(403, 'Cross-site request blocked')
      const session = await getSession()
      if (!session) throw new HttpError(401, 'Sign in to continue')
      if (role === 'admin' && session.member.role !== 'admin') throw new HttpError(403, 'Only admins can do that')
      return fn({ req, session, params: await ctx.params })
    })
}

export function open(fn: (args: { req: Request; params: Record<string, string> }) => Promise<unknown>) {
  return (req: Request, ctx: Ctx) => run(async () => fn({ req, params: await ctx.params }))
}

export async function body<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let json: unknown
  try { json = await req.json() } catch { throw new HttpError(400, 'Expected a JSON body') }
  return schema.parse(json)
}

const hits = new Map<string, number[]>()
/** Small in-memory limiter for the public endpoints. */
export function limit(key: string, max: number, windowMs = 60000) {
  const t = Date.now()
  const recent = (hits.get(key) ?? []).filter((h) => t - h < windowMs)
  if (recent.length >= max) throw new HttpError(429, 'Too many requests. Wait a minute.')
  hits.set(key, [...recent, t])
}
