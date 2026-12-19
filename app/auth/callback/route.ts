import { NextResponse } from 'next/server'
import { authClient } from '@/lib/session'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  const next = url.searchParams.get('next')
  // Only ever redirect within this site
  const dest = next && /^\/(?!\/)[\w\-/]*$/.test(next) ? next : '/set-password'
  if (code) {
    const { error } = await (await authClient()).auth.exchangeCodeForSession(code)
    if (error) return NextResponse.redirect(new URL('/login', url.origin))
  }
  // Invite links carry tokens in the URL fragment, which the browser keeps across this redirect
  return NextResponse.redirect(new URL(dest, url.origin))
}
