"use client"
import { useState, useRef } from "react"

export default function Home() {
  const [name, setName] = useState("Bellal Hossain")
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
    <div style={{ background: "#FFD400", minHeight: "100vh", padding: 12, fontFamily: "sans-serif" }}>
      <h1 style={{ textAlign: "center", fontSize: 22, fontWeight: 900 }}>👑 ROYAL LIVE CLASS</h1>

      <div style={{ display: "flex", gap: 12, background: "#FFCC00", padding: 12, borderRadius: 15 }}>
        {/* LEFT - TEACHER LONG ROOM */}
        <div style={{ width: "26%", minWidth: 220, minHeight: 600, background: "#000", borderRadius: 12, overflow: "hidden", position: "relative", border: "3px solid #fff" }}>
          <video ref={videoRef} autoPlay playsInline muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "rgba(0,0,0,.85)", color: "#fff", fontSize: 13, fontWeight: 800, textAlign: "center", padding: 10 }}>
            TEACHER - LONG ROOM<br />{name} - Click for Full Screen
          </div>
        </div>

        {/* RIGHT - 15 ROOMS */}
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, alignContent: "start" }}>
          {Array.from({ length: 15 }, (_, i) => i + 1).map((n) => (
            <div key={n} onClick={joinClass} style={{ background: "#0a1e5c", color: "#fff", borderRadius: 10, padding: 16, textAlign: "center", cursor: "pointer", minHeight: 105, position: "relative" }}>
              <div style={{ position: "absolute", top: 6, right: 6, background: "#FFCC00", color: "#000", fontSize: 10, fontWeight: 900, padding: "3px 7px", borderRadius: 8 }}>FULL</div>
              <div style={{ width: 38, height: 38, background: "#FFCC00", color: "#000", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 18, margin: "0 auto 6px" }}>{n}</div>
              <b style={{ display: "block" }}>Room {n}</b>
              <span style={{ fontSize: 11 }}>{joined ? "LIVE - Click to Join" : "EMPTY - Click to Join"}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 12, maxWidth: 600, margin: "12px auto" }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Name" style={{ flex: 1, padding: 12, borderRadius: 10, border: "1px solid #ddd" }} />
        <button onClick={joinClass} style={{ flex: 1, padding: 14, background: "#111", color: "#FFD400", fontWeight: 800, borderRadius: 10, border: 0 }}>
          {joined ? "✅ JOINED - YOU ARE LIVE" : "JOIN GROUP CLASS"}
        </button>
      </div>
    </div>
  )
} 
