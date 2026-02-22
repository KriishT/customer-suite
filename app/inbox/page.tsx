"use client"
import { useState } from "react";

const conversations = [
  {
    id: 1,
    name: "Cynthia Davis",
    email: "cdavis@mydomain.com",
    channel: "chat",
    lastMessage: "Thanks!",
    timestamp: "2m ago",
    status: "Open",
    avatar: null,
    messages: [
      { id: 1, from: "customer", text: "Hi, I'm curious about the pricing.", time: "10:42 AM" },
      { id: 2, from: "agent", text: "Hello! Sure, I can help explain our plans.", time: "10:43 AM" },
      { id: 3, from: "customer", text: "How much would I save by paying yearly?", time: "10:44 AM" },
      { id: 4, from: "agent", text: "12%, over the life of the plan.", time: "10:44 AM" },
      { id: 5, from: "customer", text: "Thanks!", time: "10:45 AM" },
    ],
    profile: {
      name: "Cynthia Davis",
      email: "cdavis@mydomain.com",
      phone: "(850) 555-1234",
      location: "USA (Tallahassee, FL)",
      channel: "Chat",
      tags: ["returning", "pricing"],
      isReturning: true,
      pastChats: 3,
      pagesViewed: ["mywebsite.com/pricing", "mywebsite.com/features", "mywebsite.com/specials", "mywebsite.com/testimonials"],
      ipAddress: "278.123.525.087",
    }
  },
  {
    id: 2,
    name: "Barbara",
    email: "barbara@example.com",
    channel: "email",
    lastMessage: "Can you check my order status?",
    timestamp: "15m ago",
    status: "Pending",
    messages: [
      { id: 1, from: "customer", text: "Can you check my order status?", time: "10:30 AM" },
    ],
    profile: { name: "Barbara", email: "barbara@example.com", phone: "(312) 555-0011", location: "USA (Chicago, IL)", channel: "Email", tags: ["order"], isReturning: false, pastChats: 1, pagesViewed: [], ipAddress: "192.168.1.1" }
  },
  {
    id: 3,
    name: "Ryan",
    email: "ryan@example.com",
    channel: "sms",
    lastMessage: "Got it, thanks for the help!",
    timestamp: "1h ago",
    status: "Closed",
    messages: [
      { id: 1, from: "agent", text: "Hi Ryan, how can I help?", time: "9:15 AM" },
      { id: 2, from: "customer", text: "Got it, thanks for the help!", time: "9:20 AM" },
    ],
    profile: { name: "Ryan", email: "ryan@example.com", phone: "(415) 555-9922", location: "USA (San Francisco, CA)", channel: "SMS", tags: ["support"], isReturning: true, pastChats: 5, pagesViewed: ["mywebsite.com/support"], ipAddress: "10.0.0.5" }
  },
  {
    id: 4,
    name: "Pearl A.",
    email: "pearl@chapman.com",
    channel: "voice",
    lastMessage: "[Voice call — 3m 22s]",
    timestamp: "2h ago",
    status: "Open",
    messages: [
      { id: 1, from: "system", text: "Voice call started — 3m 22s", time: "8:00 AM" },
      { id: 2, from: "customer", text: "I'd like to cancel my subscription.", time: "8:01 AM", isTranscript: true },
      { id: 3, from: "agent", text: "I understand. Let me pull up your account.", time: "8:02 AM", isTranscript: true },
    ],
    profile: { name: "Pearl A.", email: "pearl@chapman.com", phone: "(904) 555-3344", location: "USA (Jacksonville, FL)", channel: "Voice", tags: ["cancellation", "high-priority"], isReturning: true, pastChats: 8, pagesViewed: ["mywebsite.com/cancel"], ipAddress: "172.16.0.8" }
  },
  {
    id: 5,
    name: "Justin C.",
    email: "jc@chapman.com",
    channel: "chat",
    lastMessage: "What's your refund policy?",
    timestamp: "3h ago",
    status: "Pending",
    messages: [
      { id: 1, from: "customer", text: "What's your refund policy?", time: "7:45 AM" },
    ],
    profile: { name: "Justin C.", email: "jc@chapman.com", phone: "(503) 555-7788", location: "USA (Portland, OR)", channel: "Chat", tags: ["refund"], isReturning: false, pastChats: 0, pagesViewed: [], ipAddress: "192.168.0.22" }
  },
];

const channelIcons = {
  chat: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  ),
  email: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  sms: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13.1a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2.22h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.29 6.29l1.05-1.05a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  ),
  voice: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13.1 19.79 19.79 0 0 1 1.62 4.43 2 2 0 0 1 3.6 2.22h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9.91a16 16 0 0 0 6.29 6.29l1.05-1.05a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  ),
};

const statusColors = {
  Open: { bg: "#dcfce7", color: "#16a34a" },
  Pending: { bg: "#fef9c3", color: "#ca8a04" },
  Closed: { bg: "#f1f5f9", color: "#64748b" },
};

const channelColors = {
  chat: "#6366f1",
  email: "#0ea5e9",
  sms: "#10b981",
  voice: "#f59e0b",
};

function Avatar({ name, size = 36 }) {
  const colors = ["#6366f1", "#10b981", "#f59e0b", "#ec4899", "#0ea5e9"];
  const color = colors[name.charCodeAt(0) % colors.length];
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: color + "22", border: `2px solid ${color}`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.35, fontWeight: 600, color, flexShrink: 0
    }}>
      {name[0]}
    </div>
  );
}

export default function InboxPage() {
  const [selected, setSelected] = useState(conversations[0]);
  const [input, setInput] = useState("");
  const [noteInput, setNoteInput] = useState("");
  const [showNote, setShowNote] = useState(false);
  const [messages, setMessages] = useState(
    Object.fromEntries(conversations.map(c => [c.id, c.messages]))
  );

  const handleSend = () => {
    if (!input.trim()) return;
    const newMsg = { id: Date.now(), from: "agent", text: input.trim(), time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) };
    setMessages(prev => ({ ...prev, [selected.id]: [...prev[selected.id], newMsg] }));
    setInput("");
  };

  const handleNote = () => {
    if (!noteInput.trim()) return;
    const newMsg = { id: Date.now(), from: "note", text: noteInput.trim(), time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) };
    setMessages(prev => ({ ...prev, [selected.id]: [...prev[selected.id], newMsg] }));
    setNoteInput("");
    setShowNote(false);
  };

  const currentMessages = messages[selected.id] || [];
  const p = selected.profile;

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", display: "flex", height: "100vh", background: "#f8fafc", color: "#1e293b", overflow: "hidden" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />

      {/* Column 1 — Conversation List */}
      <div style={{ width: 280, borderRight: "1px solid #e2e8f0", background: "#fff", display: "flex", flexDirection: "column", flexShrink: 0 }}>
        <div style={{ padding: "20px 16px 12px", borderBottom: "1px solid #f1f5f9" }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: "#0f172a" }}>Inbox</h2>
          <div style={{ marginTop: 10, position: "relative" }}>
            <input placeholder="Search..." style={{
              width: "100%", padding: "8px 12px 8px 32px", borderRadius: 8,
              border: "1px solid #e2e8f0", fontSize: 13, background: "#f8fafc",
              outline: "none", boxSizing: "border-box", color: "#334155"
            }} />
            <svg style={{ position: "absolute", left: 10, top: 9, color: "#94a3b8" }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
          </div>
        </div>

        <div style={{ overflowY: "auto", flex: 1 }}>
          {conversations.map(conv => {
            const isActive = selected.id === conv.id;
            const st = statusColors[conv.status];
            return (
              <div key={conv.id} onClick={() => setSelected(conv)} style={{
                padding: "12px 16px", cursor: "pointer", borderBottom: "1px solid #f8fafc",
                background: isActive ? "#f1f5ff" : "transparent",
                borderLeft: isActive ? "3px solid #6366f1" : "3px solid transparent",
                transition: "all 0.15s"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                  <Avatar name={conv.name} size={32} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontWeight: 600, fontSize: 13, color: "#0f172a" }}>{conv.name}</span>
                      <span style={{ fontSize: 11, color: "#94a3b8" }}>{conv.timestamp}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
                      <span style={{ color: channelColors[conv.channel] }}>{channelIcons[conv.channel]}</span>
                      <span style={{ fontSize: 12, color: "#64748b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 120 }}>{conv.lastMessage}</span>
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 20, background: st.bg, color: st.color }}>{conv.status}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Column 2 — Conversation Thread */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        {/* Header */}
        <div style={{ padding: "16px 24px", borderBottom: "1px solid #e2e8f0", background: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: "#0f172a" }}>{selected.name}</div>
            <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>{selected.email}</div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {["Open", "Pending", "Closed"].map(s => (
              <button key={s} style={{
                padding: "6px 14px", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer",
                border: "1px solid #e2e8f0",
                background: selected.status === s ? "#6366f1" : "#fff",
                color: selected.status === s ? "#fff" : "#64748b"
              }}>{s}</button>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px", display: "flex", flexDirection: "column", gap: 12 }}>
          {currentMessages.map(msg => {
            if (msg.from === "system") return (
              <div key={msg.id} style={{ textAlign: "center" }}>
                <span style={{ fontSize: 12, color: "#94a3b8", background: "#f1f5f9", padding: "4px 12px", borderRadius: 20 }}>{msg.text}</span>
              </div>
            );
            if (msg.from === "note") return (
              <div key={msg.id} style={{ display: "flex", justifyContent: "center" }}>
                <div style={{ background: "#fef9c3", border: "1px dashed #fbbf24", borderRadius: 10, padding: "10px 16px", maxWidth: "60%", fontSize: 13, color: "#92400e" }}>
                  <span style={{ fontWeight: 600, fontSize: 11, display: "block", marginBottom: 4, color: "#b45309" }}>🔒 Internal note</span>
                  {msg.text}
                </div>
              </div>
            );
            const isCustomer = msg.from === "customer";
            const isTranscript = msg.isTranscript;
            return (
              <div key={msg.id} style={{ display: "flex", justifyContent: isCustomer ? "flex-start" : "flex-end" }}>
                <div style={{
                  maxWidth: "60%", padding: "10px 16px", borderRadius: 14,
                  background: isCustomer ? "#f1f5f9" : "#6366f1",
                  color: isCustomer ? "#1e293b" : "#fff",
                  fontSize: 14, lineHeight: 1.5,
                  borderBottomLeftRadius: isCustomer ? 4 : 14,
                  borderBottomRightRadius: isCustomer ? 14 : 4,
                  fontStyle: isTranscript ? "italic" : "normal",
                  opacity: isTranscript ? 0.85 : 1,
                }}>
                  {isTranscript && <span style={{ fontSize: 11, display: "block", marginBottom: 4, opacity: 0.7 }}>📞 Transcript</span>}
                  {msg.text}
                  <div style={{ fontSize: 11, marginTop: 4, opacity: 0.6, textAlign: "right" }}>{msg.time}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Input Area */}
        <div style={{ padding: "16px 24px", borderTop: "1px solid #e2e8f0", background: "#fff" }}>
          {showNote && (
            <div style={{ marginBottom: 10 }}>
              <textarea
                value={noteInput}
                onChange={e => setNoteInput(e.target.value)}
                placeholder="Add an internal note (not visible to customer)..."
                style={{
                  width: "100%", padding: "10px 14px", borderRadius: 10, border: "1px dashed #fbbf24",
                  fontSize: 13, resize: "none", background: "#fefce8", outline: "none",
                  boxSizing: "border-box", minHeight: 80, color: "#1e293b"
                }}
              />
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                <button onClick={handleNote} style={{ padding: "6px 14px", borderRadius: 8, background: "#fbbf24", color: "#fff", border: "none", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Save Note</button>
                <button onClick={() => setShowNote(false)} style={{ padding: "6px 14px", borderRadius: 8, background: "#f1f5f9", color: "#64748b", border: "none", fontSize: 13, cursor: "pointer" }}>Cancel</button>
              </div>
            </div>
          )}
          <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
              placeholder="Type a reply..."
              style={{
                flex: 1, padding: "10px 14px", borderRadius: 10, border: "1px solid #e2e8f0",
                fontSize: 14, resize: "none", outline: "none", minHeight: 44, maxHeight: 120,
                boxSizing: "border-box", fontFamily: "inherit", color: "#1e293b"
              }}
            />
            <button onClick={() => setShowNote(v => !v)} style={{
              padding: "10px 14px", borderRadius: 10, border: "1px solid #fbbf24",
              background: "#fefce8", color: "#b45309", fontSize: 12, fontWeight: 600, cursor: "pointer"
            }}>Note</button>
            <button onClick={handleSend} style={{
              padding: "10px 18px", borderRadius: 10, background: "#6366f1",
              color: "#fff", border: "none", fontWeight: 600, fontSize: 14, cursor: "pointer"
            }}>Send</button>
          </div>
        </div>
      </div>

      {/* Column 3 — Customer Profile */}
      <div style={{ width: 280, borderLeft: "1px solid #e2e8f0", background: "#fff", overflowY: "auto", flexShrink: 0 }}>
        <div style={{ padding: "20px 18px", borderBottom: "1px solid #f1f5f9", display: "flex", gap: 12, alignItems: "center" }}>
          <Avatar name={p.name} size={44} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: "#0f172a" }}>{p.name}</div>
            <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>{p.email}</div>
          </div>
        </div>

        <div style={{ padding: "16px 18px", borderBottom: "1px solid #f1f5f9" }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.05em" }}>Contact Info</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {[
              { label: "Phone", value: p.phone },
              { label: "Location", value: p.location },
              { label: "Channel", value: p.channel },
            ].map(item => (
              <div key={item.label} style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ fontSize: 12, color: "#94a3b8" }}>{item.label}</span>
                <span style={{ fontSize: 12, color: "#334155", fontWeight: 500, textAlign: "right", maxWidth: 150 }}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ padding: "16px 18px", borderBottom: "1px solid #f1f5f9" }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.05em" }}>Tags</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {p.tags.map(tag => (
              <span key={tag} style={{ padding: "3px 10px", borderRadius: 20, background: "#ede9fe", color: "#6d28d9", fontSize: 12, fontWeight: 500 }}>#{tag}</span>
            ))}
          </div>
        </div>

        {p.isReturning && (
          <div style={{ padding: "16px 18px", borderBottom: "1px solid #f1f5f9", background: "#f0fdf4" }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#16a34a", marginBottom: 4 }}>↩ Returning customer</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>You have chatted {p.pastChats} times in the past.</div>
            <a href="#" style={{ fontSize: 12, color: "#6366f1", textDecoration: "none", fontWeight: 500 }}>Transcript of this conversation</a>
          </div>
        )}

        {p.pagesViewed.length > 0 && (
          <div style={{ padding: "16px 18px", borderBottom: "1px solid #f1f5f9" }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.05em" }}>Pages Viewed</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {p.pagesViewed.map((pg, i) => (
                <div key={i} style={{ fontSize: 12, color: "#6366f1", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>→ {pg}</div>
              ))}
            </div>
          </div>
        )}

        <div style={{ padding: "16px 18px", borderBottom: "1px solid #f1f5f9" }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.05em" }}>Advanced Info</div>
          <div style={{ fontSize: 12, color: "#64748b" }}>IP Address: <span style={{ color: "#334155", fontWeight: 500 }}>{p.ipAddress}</span></div>
        </div>

        <div style={{ padding: "16px 18px" }}>
          <button style={{
            width: "100%", padding: "10px", borderRadius: 10, background: "#6366f1",
            color: "#fff", border: "none", fontWeight: 600, fontSize: 14, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8
          }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" />
            </svg>
            Send Email
          </button>
        </div>
      </div>
    </div>
  );
}