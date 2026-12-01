"use client"
import { useState, useRef } from "react"

export default function Home() {
  const [name, setName] = useState("Bellal Hossain")
  const [room, setRoom] = useState("ROYAL-101")
  const [joined, setJoined] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  const joinClass = async () => {
    setJoined(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      if (videoRef.current) videoRef.current.srcObject = stream
    } catch (e) { alert("Allow Camera + Mic") }
  }

  return (
    <div style={{ background: "#FFD400", minHeight: "100vh", padding: 20, fontFamily: "sans-serif" }}>
      <div style={{ background: "#fff", borderRadius: 20, padding: 20, maxWidth: 900, margin: "0 auto" }}>
        <h1 style={{ fontSize: 28, fontWeight: 900 }}>ROYAL GROUP CLASS - LiveKit (15)</h1>
        <p>👤 {name} | Room: {room}</p>

        <video ref={videoRef} autoPlay playsInline muted
          style={{ width: "100%", height: 360, background: "#111", borderRadius: 16, objectFit: "cover" }} />

        <div style={{ display: "flex", gap: 10, marginTop: 15 }}>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Your Name"
            style={{ flex: 1, padding: 12, borderRadius: 10, border: "1px solid #ddd" }} />
          <input value={room} onChange={e => setRoom(e.target.value)} placeholder="Room ID"
            style={{ flex: 1, padding: 12, borderRadius: 10, border: "1px solid #ddd" }} />
        </div>

        <button onClick={joinClass}
          style={{ width: "100%", marginTop: 15, padding: 16, background: "#111", color: "#FFD400", fontWeight: 800, fontSize: 18, borderRadius: 12, border: "none", cursor: "pointer" }}>
          {joined ? "✅ JOINED - YOU ARE LIVE" : "JOIN GROUP CLASS"}
        </button>
        <p style={{ textAlign: "center", marginTop: 10 }}>🎤 Mic &nbsp; 📷 Camera &nbsp; | ROYAL TUTORIAL</p>
      </div>
    </div>
  )
} 