# Tideline

A support workspace that puts chat, email, SMS and calls in one queue, ordered by how much time is left to reply.

Design file: https://www.figma.com/design/MdRomHQOudUPyiafNwjY4Z

![Overview](docs/overview.png)
![Inbox](docs/inbox.png)

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 and choose **Explore as admin**. With no keys set it runs in **demo mode**: made-up data held in memory, nothing sent to anyone, reset on restart.

Check everything end to end (with the server running and freshly started):

```bash
npm run smoke
```

## What is in it

| Area | What works |
|---|---|
| Overview | Who is waiting and for how long, volume by hour, channels, tags, team load |
| Inbox | Search and filters, assign, tag, status, internal notes, suggested replies, retry failed sends |
| Contacts | Add, search, filter by tag, merge duplicates, CSV export |
| Broadcasts | Tag audience, recipient preview, confirmation, batched sending, opens, unsubscribe, retry |
| Assistant | Answers from your policies, hand-off rules, test box |
| Chat widget | One script tag, replies in the inbox, email capture |
| Analytics, billing | Computed from conversations and the usage log |
| Team, settings | Invites, admin and member roles, several workspaces, reply targets, phone number |

## The design idea

Most inboxes sort by newest. The useful question is who is about to be let down. Every waiting conversation carries a **tide line**: time waited against that channel's reply target, teal, then amber at 60%, then red once overdue. Colour is kept for urgency and action only.

## Connecting real services

Copy `.env.example` to `.env.local`. Demo mode turns off once Supabase is configured.

1. **Database and sign-in:** create a Supabase project, run `supabase/schema.sql`, then follow `supabase/first-admin.sql`. Add `<app url>/auth/callback` and `<app url>/set-password` to the allowed redirect URLs.
2. **Email:** set `RESEND_API_KEY` and a verified `EMAIL_FROM`. For inbound mail, post `{ from, to, subject, text, messageId }` to `/api/webhooks/email` with the header `x-webhook-secret`.
3. **SMS and voice:** set the Twilio variables. Webhooks: `/api/webhooks/sms`, `/api/webhooks/voice`, `/api/webhooks/voice/status`. They need a public `NEXT_PUBLIC_APP_URL`.
4. **AI:** set `ANTHROPIC_API_KEY`. Without it, replies quote the closest policy line.

## Not done

- The live Supabase, Resend and Twilio paths have **not** been run against real accounts. Only demo mode is tested.
- No deployment, CI or domain setup.
- Billing estimates cost from usage at illustrative rates. It does not take payments.
- Broadcasts send inside the request, which suits small lists. A large list needs a job queue.
- Rate limiting is per server process.

Built with Next.js, React, TypeScript, Tailwind and Supabase.
