/** Demo mode runs on in-memory sample data. It is on when no database is configured. */
export const isDemo = () =>
  process.env.DEMO_MODE === 'true' || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY

export const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '')

/** External services are never called from demo mode, so sample data can't reach real people. */
export const canEmail = () => !isDemo() && !!process.env.RESEND_API_KEY
export const canSms = () =>
  !isDemo() && !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER)
export const hasAi = () => !!process.env.ANTHROPIC_API_KEY
