"use client";
import { useState, useRef, useEffect } from "react";
import { Room, RoomEvent, createLocalTracks } from "livekit-client";

const ROOMS = Array.from({ length: 15 }, (_, i) => `Room ${i + 1}`);

export default function Home() {
  const [name, setName] = useState("");
  const [selectedRoom, setSelectedRoom] = useState("Room 1");
  const [joined, setJoined] = useState(false);
  const [status, setStatus] = useState("");
  const roomRef = useRef<Room | null>(null);
  const localRef = useRef<HTMLDivElement>(null);
  const remoteRef = useRef<HTMLDivElement>(null);

  const join = async () => {
    if (!name) return alert("Enter your name");
    setStatus("Connecting...");
    try {
      const res = await fetch("/api/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomName: selectedRoom, participantName: name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Token failed");

      const room = new Room();
      roomRef.current = room;

      room.on(RoomEvent.TrackSubscribed, (track) => {
        if (track.kind === "video" || track.kind === "audio") {
          const el = track.attach();
          if (track.kind === "video") { el.style.width = "100%"; el.style.borderRadius = "12px"; remoteRef.current?.appendChild(el); }
          else remoteRef.current?.appendChild(el);
        }
      });
      room.on(RoomEvent.TrackUnsubscribed, (track) => track.detach().forEach((e) => e.remove()));

      await room.connect(data.url, data.token);
      const tracks = await createLocalTracks({ audio: true, video: true });
      for (const t of tracks) {
        await room.localParticipant.publishTrack(t);
        if (t.kind === "video") {
          const el = t.attach();
          el.style.width = "100%"; el.style.borderRadius = "12px";
          localRef.current?.appendChild(el);
        }
      }
      setJoined(true);
      setStatus(`✅ Joined ${selectedRoom} as ${name}`);
    } catch (e: any) {
      setStatus("❌ " + e.message);
    }
  };

  const leave = async () => {
    await roomRef.current?.disconnect();
    if (localRef.current) localRef.current.innerHTML = "";
    if (remoteRef.current) remoteRef.current.innerHTML = "";
    setJoined(false); setStatus("Left class");
  };

  return (
    <div style={{ background: "#0a0a0a", color: "white", minHeight: "100vh", padding: 20, fontFamily: "sans-serif" }}>
      <h1 style={{ color: "#FFD700", textAlign: "center", fontSize: 32 }}>👑 ROYAL TUTORIAL</h1>
      <p style={{ textAlign: "center", color: "#aaa" }}>Live Classes • 15 Rooms • Teacher + Students</p>

      {!joined ? (
        <div style={{ maxWidth: 420, margin: "30px auto", background: "#1a1a1a", padding: 24, borderRadius: 16, border: "1px solid #FFD700" }}>
          <label>Your Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ahmed" style={{ width: "100%", padding: 12, marginTop: 6, marginBottom: 16, borderRadius: 8, background: "#222", color: "white", border: "1px solid #333" }} />
          <label>Select Room</label>
          <select value={selectedRoom} onChange={(e) => setSelectedRoom(e.target.value)} style={{ width: "100%", padding: 12, marginTop: 6, marginBottom: 16, borderRadius: 8, background: "#222", color: "white" }}>
            {ROOMS.map((r) => <option key={r}>{r}</option>)}
          </select>
          <button onClick={join} style={{ width: "100%", padding: 14, background: "#FFD700", color: "black", fontWeight: "bold", borderRadius: 8, border: "none", cursor: "pointer" }}>🎥 JOIN LIVE CLASS</button>
          <p style={{ marginTop: 12, fontSize: 13, color: "#ccc", textAlign: "center" }}>{status}</p>
        </div>
      ) : (
        <div style={{ maxWidth: 900, margin: "20px auto" }}>
          <p style={{ textAlign: "center" }}>{status} <button onClick={leave} style={{ marginLeft: 10, padding: "8px 16px", background: "red", color: "white", border: "none", borderRadius: 8, cursor: "pointer" }}>Leave</button></p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 16 }}>
            <div><p>📹 You - {name}</p><div ref={localRef} style={{ background: "#222", borderRadius: 12, minHeight: 200 }} /></div>
            <div><p>👩‍🏫 Teacher / Others</p><div ref={remoteRef} style={{ background: "#222", borderRadius: 12, minHeight: 200 }} /></div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8, marginTop: 24 }}>
            {ROOMS.map((r) => <button key={r} onClick={() => setSelectedRoom(r)} style={{ padding: 10, borderRadius: 8, background: r === selectedRoom ? "#FFD700" : "#222", color: r === selectedRoom ? "black" : "white", border: "1px solid #444" }}>{r}</button>)}
          </div>
        </div>
      )}
    </div>
  );
} 
