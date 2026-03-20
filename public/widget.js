(function () {
  var script = document.currentScript
  var workspaceId = script ? script.getAttribute('data-workspace') : null

  if (!workspaceId) {
    console.warn('[Studio23] Missing data-workspace attribute.')
    return
  }

  var baseUrl = script.src.replace('/widget.js', '')

  // Inject styles
  var style = document.createElement('style')
  style.innerHTML = `
    #s23-bubble {
      position: fixed;
      bottom: 24px;
      right: 24px;
      width: 54px;
      height: 54px;
      background: #4f46e5;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 24px rgba(79,70,229,0.45);
      z-index: 999999;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    #s23-bubble:hover {
      transform: scale(1.08);
      box-shadow: 0 6px 28px rgba(79,70,229,0.55);
    }
    #s23-bubble svg {
      width: 24px;
      height: 24px;
      fill: none;
      stroke: white;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    #s23-frame {
      position: fixed;
      bottom: 90px;
      right: 24px;
      width: 360px;
      height: 520px;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 8px 40px rgba(0,0,0,0.15);
      z-index: 999998;
      border: none;
      opacity: 0;
      pointer-events: none;
      transform: translateY(12px) scale(0.97);
      transition: opacity 0.2s ease, transform 0.2s ease;
    }
    #s23-frame.open {
      opacity: 1;
      pointer-events: all;
      transform: translateY(0) scale(1);
    }
    @media (max-width: 480px) {
      #s23-frame {
        width: 100vw;
        height: 100vh;
        bottom: 0;
        right: 0;
        border-radius: 0;
      }
    }
  `
  document.head.appendChild(style)

  // Chat bubble
  var bubble = document.createElement('div')
  bubble.id = 's23-bubble'
  bubble.setAttribute('aria-label', 'Open chat')
  bubble.innerHTML = `<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`
  document.body.appendChild(bubble)

  // Iframe
  var frame = document.createElement('iframe')
  frame.id = 's23-frame'
  frame.src = baseUrl + '/chat/' + workspaceId
  frame.allow = 'clipboard-write'
  frame.title = 'Support Chat'
  document.body.appendChild(frame)

  // Toggle open/close
  var isOpen = false

  bubble.addEventListener('click', function () {
    isOpen = !isOpen
    frame.classList.toggle('open', isOpen)
    bubble.setAttribute('aria-label', isOpen ? 'Close chat' : 'Open chat')
    bubble.innerHTML = isOpen
      ? `<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`
      : `<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`
  })
})()