// End-to-end checks against a running demo-mode server:  npm run dev, then npm run smoke
import assert from 'node:assert/strict'

const BASE = process.env.BASE_URL || 'http://localhost:3000'
let passed = 0, failed = 0
const test = async (name, fn) => {
  try { await fn(); passed++; console.log('  ok  ', name) } catch (e) { failed++; console.log('  FAIL', name, '\n      ', e.message) }
}
function client() {
  const jar = new Map()
  return async (path, { method = 'GET', json, form, headers = {} } = {}) => {
    const res = await fetch(BASE + path, {
      method, redirect: 'manual',
      headers: { ...(json ? { 'content-type': 'application/json' } : {}), cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '), ...headers },
      body: json ? JSON.stringify(json) : form ? new URLSearchParams(form) : undefined,
    })
    for (const c of res.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split('='); if (v) jar.set(k, v); else jar.delete(k) }
    const text = await res.text()
    let data; try { data = JSON.parse(text) } catch { data = text }
    return { status: res.status, data, headers: res.headers }
  }
}
const admin = client(), member = client(), anon = client()
const list = async () => (await admin('/api/conversations')).data
const find = async (name) => (await list()).find((c) => c.name === name)

await test('signed-out visitors are turned away', async () => {
  assert.equal((await anon('/api/conversations')).status, 401)
  assert.equal((await anon('/')).status, 307)
})
await test('demo sign-in for both roles', async () => {
  assert.equal((await admin('/api/auth/login', { method: 'POST', json: { demoRole: 'admin' } })).status, 200)
  assert.equal((await member('/api/auth/login', { method: 'POST', json: { demoRole: 'member' } })).status, 200)
  assert.equal((await member('/api/me')).data.user.role, 'member')
})
await test('members cannot use admin features', async () => {
  for (const [p, o] of [['/api/billing'], ['/api/broadcasts', { method: 'POST', json: { action: 'send', subject: 'a', body: 'b' } }], ['/api/team', { method: 'POST', json: { email: 'x@example.com', name: 'X', role: 'admin' } }], ['/api/settings', { method: 'PUT', json: {} }]])
    assert.equal((await member(p, o)).status, 403, p)
})
await test('cross-site writes are blocked', async () => {
  const r = await admin('/api/auth/logout', { method: 'POST' })
  assert.equal(r.status, 200)
  await admin('/api/auth/login', { method: 'POST', json: { demoRole: 'admin' } })
  assert.equal((await admin('/api/contacts', { method: 'POST', headers: { origin: 'https://evil.example' }, json: { full_name: 'x', email: 'x@example.com' } })).status, 403)
})
await test('overview, analytics (3 ranges + CSV) and billing compute', async () => {
  const o = (await admin('/api/overview')).data
  assert.ok(o.waiting > 0 && o.overdue > 0 && o.resolved > 0)
  assert.ok(o.hourly.length === 16)
  for (const r of ['7d', '30d', 'month']) assert.ok((await admin(`/api/analytics?range=${r}`)).data.current.conversations > 0, r)
  assert.match((await admin('/api/analytics?range=7d&format=csv')).data, /^day,/)
  assert.ok((await admin('/api/billing')).data.usage > 0)
})
await test('queue is ordered most overdue first', async () => {
  assert.deepEqual((await list()).slice(0, 2).map((c) => c.name), ['Marcus Bell', 'Priya Raman'])
})
await test('reply, internal note, assign, tag, resolve, reopen', async () => {
  const c = await find('Aisha Khan')
  const url = `/api/conversations/${c.id}`
  assert.match((await admin(`${url}/suggest`)).data.reply, /Canada/)
  assert.equal((await admin(`${url}/messages`, { method: 'POST', json: { text: 'Yes we do.' } })).data.delivery, 'simulated')
  await admin(`${url}/messages`, { method: 'POST', json: { text: 'secret note', note: true } })
  assert.equal((await admin(url, { method: 'PATCH', json: { assigned_to: 'u-jonas', tags: ['Sales', 'Canada'] } })).status, 200)
  assert.equal((await admin(url, { method: 'PATCH', json: { assigned_to: 'nobody' } })).status, 400)
  let d = (await admin(url)).data
  assert.equal(d.conversation.waiting_since, null)
  assert.equal(d.conversation.assigned_to, 'u-jonas')
  assert.ok((await member('/api/me')).data.notifications.some((n) => /assigned you/.test(n.text)))
  assert.ok((await admin('/api/me')).data.tags.includes('Canada'))
  await admin(url, { method: 'PATCH', json: { status: 'resolved' } })
  d = (await admin(url)).data
  assert.ok(d.conversation.resolved_at)
  await admin(url, { method: 'PATCH', json: { status: 'open' } })
  assert.equal((await admin(url)).data.conversation.resolved_at, null)
})
let token
await test('chat widget: assistant answers from policy, notes never leak', async () => {
  const r = await anon('/api/chat', { method: 'POST', json: { workspace: 'harbor-pine', text: 'Do you ship to Canada?' } })
  assert.equal(r.status, 200, JSON.stringify(r.data))
  token = r.data.token
  assert.equal(r.data.messages.length, 2)
  assert.match(r.data.messages[1].body, /Canada/)
  const conv = (await list()).find((c) => c.channel === 'chat' && c.name === 'Website visitor')
  await admin(`/api/conversations/${conv.id}/messages`, { method: 'POST', json: { text: 'do not show this', note: true } })
  const seen = (await anon('/api/chat', { headers: { 'x-chat-token': token } })).data
  assert.ok(!JSON.stringify(seen).includes('do not show this'))
  assert.equal((await anon('/api/chat', { headers: { 'x-chat-token': 'a'.repeat(64) } })).status, 404)
})
await test('chat widget: refund request hands off to a person', async () => {
  const r = await anon('/api/chat', { method: 'POST', json: { workspace: 'harbor-pine', token, text: 'I want a refund' } })
  assert.equal(r.data.needsHuman, true)
})
await test('chat widget: email capture links to existing contact without exposing history', async () => {
  const before = (await admin('/api/contacts')).data.total
  const r = await anon('/api/chat', { method: 'POST', json: { workspace: 'harbor-pine', token, email: 'PRIYA.R@example.com' } })
  assert.equal(r.data.hasEmail, true)
  assert.ok(!JSON.stringify(r.data).includes('HP-20418'))
  assert.equal((await admin('/api/contacts')).data.total, before - 1)
})
await test('inbound SMS creates contact + conversation once, even if retried', async () => {
  const form = { From: '+15550001111', To: '+10000000000', Body: 'Is the oak table in stock?', MessageSid: 'SM1' }
  await anon('/api/webhooks/sms', { method: 'POST', form })
  await anon('/api/webhooks/sms', { method: 'POST', form })
  const c = await find('+15550001111')
  const d = (await admin(`/api/conversations/${c.id}`)).data
  assert.equal(d.messages.filter((m) => m.sender === 'customer').length, 1)
})
await test('inbound email links to the existing contact and strips quoted text', async () => {
  const before = (await admin('/api/contacts')).data.total
  const r = await anon('/api/webhooks/email', { method: 'POST', json: { from: 'Marcus Bell <marcus@example.com>', to: 'help@harborandpine.example', subject: 'Invoice', text: 'Please send an invoice.\n> old stuff', messageId: 'e1' } })
  assert.equal(r.status, 200, JSON.stringify(r.data))
  assert.equal((await admin('/api/contacts')).data.total, before)
  const c = (await list()).find((x) => x.name === 'Marcus Bell' && x.channel === 'email')
  assert.equal(c.preview, 'Please send an invoice.')
})
await test('voice call: greets, answers, hands off, logs minutes', async () => {
  const base = { From: '+15550002222', To: '+10000000000', CallSid: 'CA1' }
  await admin('/api/assistant', { method: 'PUT', json: { ...(await admin('/api/assistant')).data, channels: { chat: true, email: false, sms: true, voice: true } } })
  assert.match((await anon('/api/webhooks/voice', { method: 'POST', form: base })).data, /<Gather/)
  assert.match((await anon('/api/webhooks/voice', { method: 'POST', form: { ...base, SpeechResult: 'how long does standard shipping take' } })).data, /3 to 5/)
  assert.match((await anon('/api/webhooks/voice', { method: 'POST', form: { ...base, SpeechResult: 'let me speak to a human' } })).data, /call you back/)
  await anon('/api/webhooks/voice/status', { method: 'POST', form: { ...base, CallStatus: 'completed', CallDuration: '130' } })
  assert.ok((await admin('/api/billing')).data.lines.some((l) => l.type === 'voice_minute'))
})
await test('contacts: add, dedupe, tag filter, search, safe CSV', async () => {
  const add = (json) => admin('/api/contacts', { method: 'POST', json })
  assert.equal((await add({ full_name: '=HYPERLINK("x")', email: 'new@example.com', tags: ['VIP'] })).data.created, true)
  assert.equal((await add({ full_name: 'Again', email: 'NEW@example.com' })).data.created, false)
  assert.equal((await add({ full_name: 'No address' })).status, 400)
  assert.ok((await admin('/api/contacts?tag=VIP')).data.contacts.every((c) => c.tags.includes('VIP')))
  assert.equal((await admin('/api/contacts?q=new@example')).data.matched, 1)
  assert.match((await admin('/api/contacts?format=csv')).data, /"'=HYPERLINK/)
})
await test('one-off email lands in the inbox; conversation export works', async () => {
  const contact = (await admin('/api/contacts?q=owen.b')).data.contacts[0]
  const r = await member('/api/contacts/email', { method: 'POST', json: { contactId: contact.id, subject: 'Your quote', text: 'Here it is.' } })
  assert.equal(r.data.delivery, 'simulated', JSON.stringify(r.data))
  assert.equal((await find('Owen Brandt')).preview, 'Here it is.')
  const csv = (await admin('/api/export')).data
  assert.match(csv, /^conversation_id,/)
  assert.ok(csv.includes('Here it is.'))
  assert.equal((await member('/api/export')).status, 403)
})
await test('broadcast: preview, stale-count guard, send, usage, opens, unsubscribe', async () => {
  const preview = (await admin('/api/broadcasts?tag=VIP')).data.audience
  const send = (expected) => admin('/api/broadcasts', { method: 'POST', json: { action: 'send', subject: 'Hello', body: 'Hi {{first_name}}', tags: ['VIP'], expected } })
  assert.equal((await send(preview.count + 1)).status, 409)
  assert.equal((await send(preview.count)).data.recipients, preview.count)
  const b = (await admin('/api/broadcasts')).data.broadcasts[0]
  assert.equal(b.delivered, preview.count)
  assert.ok((await admin('/api/billing')).data.lines.some((l) => l.type === 'broadcast_email'))
  const old = (await admin('/api/broadcasts')).data.broadcasts.find((x) => x.failed > 0)
  await admin('/api/broadcasts', { method: 'POST', json: { action: 'retry', id: old.id } })
  assert.equal((await admin('/api/broadcasts')).data.broadcasts.find((x) => x.id === old.id).failed, 0)
  assert.equal((await anon('/api/track/unknown')).headers.get('content-type'), 'image/gif')
})
await test('assistant: test box uses unsaved settings', async () => {
  const config = (await admin('/api/assistant')).data
  const r = await admin('/api/assistant', { method: 'POST', json: { question: 'what colour is the moon', config } })
  assert.ok(r.data.handoff)
})
await test('team: invite, duplicate refused, change role, remove, not yourself', async () => {
  const invite = { method: 'POST', json: { email: 'lee@example.com', name: 'Lee Park', role: 'member' } }
  assert.equal((await admin('/api/team', invite)).status, 200)
  assert.equal((await admin('/api/team', invite)).status, 409)
  const lee = (await admin('/api/team')).data.find((m) => m.email === 'lee@example.com')
  assert.equal((await admin('/api/team', { method: 'PATCH', json: { userId: lee.id, role: 'admin' } })).status, 200)
  assert.equal((await admin('/api/team', { method: 'PATCH', json: { userId: lee.id, remove: true } })).status, 200)
  assert.equal((await admin('/api/team', { method: 'PATCH', json: { userId: 'u-maya', remove: true } })).status, 400)
})
await test('settings and phone number', async () => {
  const ws = (await admin('/api/me')).data.workspace
  const json = { name: ws.name, support_email: ws.support_email, timezone: ws.timezone, greeting: 'Hello there', monthly_budget: 300, reply_targets: ws.reply_targets }
  assert.equal((await admin('/api/settings', { method: 'PUT', json })).status, 200)
  assert.equal((await admin('/api/settings', { method: 'PUT', json: { ...json, timezone: 'Mars/Base' } })).status, 400)
  assert.equal((await admin('/api/settings/number', { method: 'POST', json: { areaCode: '716' } })).status, 400, 'needs confirm')
  assert.equal((await admin('/api/settings/number', { method: 'POST', json: { areaCode: '716', confirm: true } })).data.simulated, true)
})
await test('workspaces are isolated', async () => {
  const c = (await list())[0]
  assert.equal((await member('/api/me', { method: 'PATCH', json: { workspaceId: 'northlight' } })).status, 403)
  await admin('/api/me', { method: 'PATCH', json: { workspaceId: 'northlight' } })
  assert.equal((await list()).length, 0)
  assert.equal((await admin('/api/contacts')).data.total, 0)
  assert.equal((await admin(`/api/conversations/${c.id}`)).status, 404)
  await admin('/api/me', { method: 'PATCH', json: { workspaceId: 'harbor-pine' } })
})

console.log(`\n${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
