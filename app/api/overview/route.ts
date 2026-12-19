import { authed } from '@/lib/http'
import { overview } from '@/lib/services/analytics'

export const GET = authed(({ session }) => overview(session.workspace))
