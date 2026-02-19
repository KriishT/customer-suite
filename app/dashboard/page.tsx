const agents = [
  { name: "John", initials: "J", color: "#6366f1", availability: 85, totalChats: 48, responseTime: "20s", missedChats: 2, chatRating: 5 },
  { name: "James", initials: "Ja", color: "#10b981", availability: 72, totalChats: 72, responseTime: "44s", missedChats: 10, chatRating: 4.5 },
  { name: "Mike", initials: "M", color: "#f59e0b", availability: 45, totalChats: 59, responseTime: "22s", missedChats: 6, chatRating: 5 },
];

function PieChart({ great, review }) {
  const total = great + review;
  const greatPct = great / total;
  const reviewPct = review / total;
  const r = 70;
  const cx = 90;
  const cy = 90;
  const circumference = 2 * Math.PI * r;
  const greatDash = greatPct * circumference;
  const reviewDash = reviewPct * circumference;
  const reviewOffset = -greatDash;

  return (
    <svg width="180" height="180" viewBox="0 0 180 180">
      {/* Great chats slice - light blue */}
      <circle
        cx={cx} cy={cy} r={r}
        fill="none"
        stroke="#bfdbfe"
        strokeWidth="36"
        strokeDasharray={`${greatDash} ${circumference - greatDash}`}
        strokeDashoffset={circumference / 4}
        style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%" }}
      />
      {/* Review chats slice - brownish red */}
      <circle
        cx={cx} cy={cy} r={r}
        fill="none"
        stroke="#b45309"
        strokeWidth="36"
        strokeDasharray={`${reviewDash} ${circumference - reviewDash}`}
        strokeDashoffset={circumference / 4 - greatDash}
        style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%" }}
      />
    </svg>
  );
}

function AvailabilityBar({ value }) {
  const color = value >= 70 ? "#22c55e" : value >= 50 ? "#eab308" : "#f97316";
  return (
    <div style={{ width: 120, height: 8, background: "#e5e7eb", borderRadius: 4, overflow: "hidden" }}>
      <div style={{ width: `${value}%`, height: "100%", background: color, borderRadius: 4, transition: "width 0.6s ease" }} />
    </div>
  );
}

function Avatar({ name, color }) {
  return (
    <div style={{
      width: 34, height: 34, borderRadius: "50%", background: color + "22",
      border: `2px solid ${color}`, display: "flex", alignItems: "center",
      justifyContent: "center", fontSize: 12, fontWeight: 600, color, flexShrink: 0
    }}>
      {name[0]}
    </div>
  );
}

export default function Dashboard() {
  const great = 54;
  const review = 3;

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", background: "#f8fafc", minHeight: "100vh", padding: "32px 24px", color: "#1e293b" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />

      {/* Customer Satisfaction Section */}
      <div style={{ background: "#fff", borderRadius: 16, padding: "28px 32px", marginBottom: 24, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 28, color: "#0f172a" }}>Customer satisfaction</h2>

        <div style={{ display: "flex", alignItems: "center", gap: 48 }}>
          {/* Great chats */}
          <div style={{ textAlign: "center", minWidth: 140 }}>
            <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 4, fontWeight: 500 }}>Great chats</div>
            <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 8 }}>Average chats ratings 4 stars or greater</div>
            <div style={{ fontSize: 52, fontWeight: 700, lineHeight: 1, color: "#0f172a", marginBottom: 8 }}>{great}</div>
            <a href="#" style={{ fontSize: 13, color: "#6366f1", textDecoration: "none", fontWeight: 500 }}>View transcripts</a>
          </div>

          {/* Pie Chart */}
          <div style={{ flex: 1, display: "flex", justifyContent: "center" }}>
            <PieChart great={great} review={review} />
          </div>

          {/* Chats to review */}
          <div style={{ textAlign: "center", minWidth: 140 }}>
            <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 4, fontWeight: 500 }}>Chats to review</div>
            <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 8 }}>Average chats ratings below 4 stars</div>
            <div style={{ fontSize: 52, fontWeight: 700, lineHeight: 1, color: "#0f172a", marginBottom: 8 }}>{review}</div>
            <a href="#" style={{ fontSize: 13, color: "#6366f1", textDecoration: "none", fontWeight: 500 }}>View transcripts</a>
          </div>
        </div>
      </div>

      {/* Agent Activity Section */}
      <div style={{ background: "#fff", borderRadius: 16, padding: "28px 32px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 24, color: "#0f172a" }}>Agent activity</h2>

        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
              <th style={{ textAlign: "left", paddingBottom: 12, fontSize: 12, fontWeight: 600, color: "#94a3b8", width: 160 }}></th>
              <th style={{ textAlign: "left", paddingBottom: 12, fontSize: 12, fontWeight: 600, color: "#94a3b8", width: 160 }}>Availability</th>
              <th style={{ textAlign: "left", paddingBottom: 12, fontSize: 12, fontWeight: 600, color: "#94a3b8" }}>Total chats</th>
              <th style={{ textAlign: "left", paddingBottom: 12, fontSize: 12, fontWeight: 600, color: "#94a3b8" }}>Response time</th>
              <th style={{ textAlign: "left", paddingBottom: 12, fontSize: 12, fontWeight: 600, color: "#94a3b8" }}>Missed chats</th>
              <th style={{ textAlign: "left", paddingBottom: 12, fontSize: 12, fontWeight: 600, color: "#94a3b8" }}>Chat rating</th>
            </tr>
          </thead>
          <tbody>
            {agents.map((agent, i) => (
              <tr key={agent.name} style={{ borderBottom: i < agents.length - 1 ? "1px solid #f8fafc" : "none" }}>
                <td style={{ padding: "16px 0", display: "flex", alignItems: "center", gap: 12 }}>
                  <Avatar name={agent.name} color={agent.color} />
                  <span style={{ fontWeight: 500, fontSize: 14 }}>{agent.name}</span>
                </td>
                <td style={{ padding: "16px 0" }}>
                  <AvailabilityBar value={agent.availability} />
                </td>
                <td style={{ padding: "16px 0", fontSize: 14, color: "#334155" }}>{agent.totalChats}</td>
                <td style={{ padding: "16px 0", fontSize: 14, color: "#334155" }}>{agent.responseTime}</td>
                <td style={{ padding: "16px 0", fontSize: 14, color: "#334155" }}>{agent.missedChats}</td>
                <td style={{ padding: "16px 0", fontSize: 14, color: "#334155" }}>{agent.chatRating}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}