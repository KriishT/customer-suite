(function () {
  var script = document.currentScript
  var workspace = script && script.getAttribute('data-workspace')
  if (!workspace) {
    console.warn('[Tideline] Add data-workspace to the widget script tag.')
    return
  }
  var base = new URL(script.src).origin

  var style = document.createElement('style')
  style.textContent =
    '#tl-bubble{position:fixed;bottom:24px;right:24px;width:54px;height:54px;border:0;border-radius:50%;background:#0b6e69;color:#fff;cursor:pointer;box-shadow:0 6px 24px rgba(16,24,29,.25);z-index:999999;display:flex;align-items:center;justify-content:center}' +
    '#tl-frame{position:fixed;bottom:90px;right:24px;width:360px;height:520px;max-height:calc(100vh - 110px);border:1px solid #e3e0d8;border-radius:16px;box-shadow:0 12px 40px rgba(16,24,29,.18);z-index:999998;background:#fff;display:none}' +
    '#tl-frame.open{display:block}' +
    '@media (max-width:480px){#tl-frame{inset:0 0 86px 0;width:100%;height:auto;max-height:none;border-radius:0}}'
  document.head.appendChild(style)

  var open = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
  var close = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>'
  var bubble = document.createElement('button')
  bubble.id = 'tl-bubble'
  bubble.type = 'button'
  bubble.setAttribute('aria-label', 'Open chat')
  bubble.innerHTML = open
  var frame = null

  bubble.addEventListener('click', function () {
    // The chat only loads once someone asks for it
    if (!frame) {
      frame = document.createElement('iframe')
      frame.id = 'tl-frame'
      frame.title = 'Support chat'
      frame.src = base + '/chat/' + encodeURIComponent(workspace)
      document.body.appendChild(frame)
    }
    var isOpen = frame.classList.toggle('open')
    bubble.setAttribute('aria-label', isOpen ? 'Close chat' : 'Open chat')
    bubble.innerHTML = isOpen ? close : open
  })
  document.body.appendChild(bubble)
})()
