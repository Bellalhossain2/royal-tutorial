"use client";
import { useState, useRef, useEffect } from "react";
import { Room, RoomEvent, createLocalTracks, RemoteParticipant, Track } from "livekit-client";

const ROOMS = Array.from({ length: 15 }, (_, i) => `Room ${i + 1}`);

export default function Home() {
  const [name, setName] = useState("");
  const [selectedRoom, setSelectedRoom] = useState("Room 1");
  const [joined, setJoined] = useState(false);
  const [status, setStatus] = useState("");
  const roomRef = useRef<Room | null>(null);
  const localRef = useRef<HTMLDivElement>(null);
  const remoteRef = useRef<HTMLDivElement>(null);

  // Keep one div per remote person, so videos don't stack
  const remoteDivs = useRef<Map<string, HTMLDivElement>>(new Map());

  const getRemoteDiv = (participantId: string, participantName: string) => {
    if (!remoteDivs.current.has(participantId)) {
      const div = document.createElement("div");
      div.style.position = "relative";
      div.style.background = "#222";
      div.style.borderRadius = "12px";
      div.style.overflow = "hidden";
      div.style.minHeight = "200px";
      const label = document.createElement("p");
      label.innerText = `👩‍🏫 ${participantName}`;
      label.style.position = "absolute";
      label.style.top = "8px";
      label.style.left = "8px";
      label.style.zIndex = "10";
      label.style.background = "rgba(0,0,0,0.6)";
      label.style.padding = "4px 8px";
      label.style.borderRadius = "6px";
      label.style.fontSize = "12px";
      div.appendChild(label);
      remoteRef.current?.appendChild(div);
      remoteDivs.current.set(participantId, div);
    }
    return remoteDivs.current.get(participantId)!;
  };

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

      // FIX 1: When someone joins, attach their video to THEIR OWN box
      room.on(RoomEvent.TrackSubscribed, (track, publication, participant: RemoteParticipant) => {
        if (track.kind === Track.Kind.Video) {
          const el = track.attach();
          el.style.width = "100%";
          el.style.borderRadius = "12px";
          el.style.display = "block";
          const div = getRemoteDiv(participant.identity, participant.name || participant.identity);
          div.appendChild(el);
        }
        if (track.kind === Track.Kind.Audio) {
          const el = track.attach();
          divAppendAudio(el);
        }
      });

      const divAppendAudio = (el: HTMLElement) => {
        el.style.display = "none";
        remoteRef.current?.appendChild(el);
      };

      // FIX 2: Remove that person's box when they leave
      room.on(RoomEvent.TrackUnsubscribed, (track, publication, participant) => {
        track.detach().forEach((e) => e.remove());
      });
      room.on(RoomEvent.ParticipantDisconnected, (participant) => {
        const div = remoteDivs.current.get(participant.identity);
        if (div) div.remove();
        remoteDivs.current.delete(participant.identity);
      });

      await room.connect(data.url, data.token);

      // FIX 3: Show people who were ALREADY in the room before you joined
      room.remoteParticipants.forEach((p) => {
        p.trackPublications.forEach((pub) => {
          if (pub.track) {
            const track = pub.track;
            if (track.kind === Track.Kind.Video) {
              const el = track.attach();
              el.style.width = "100%";
              const div = getRemoteDiv(p.identity, p.name || p.identity);
              div.appendChild(el);
            }
          }
        });
      });

      // FIX 4: Clear old local video before adding new one
      if (localRef.current) localRef.current.innerHTML = "";
      const tracks = await createLocalTracks({ audio: true, video: true });
      for (const t of tracks) {
        await room.localParticipant.publishTrack(t);
        if (t.kind === Track.Kind.Video) {
          const el = t.attach();
          el.style.width = "100%";
          el.style.borderRadius = "12px";
          // Mirror for selfie view
          (el as HTMLVideoElement).style.transform = "scaleX(-1)";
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
    remoteDivs.current.clear();
    setJoined(false);
    setStatus("Left class");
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
            <div><p>📹 You - {name}</p><div ref={localRef} style={{ background: "#222", borderRadius: 12, minHeight: 200, overflow: "hidden" }} /></div>
            <div><p>👩‍🏫 Teacher / Others</p><div ref={remoteRef} style={{ display: "flex", flexDirection: "column", gap: 12 }} /></div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 8, marginTop: 24 }}>
            {ROOMS.map((r) => <button key={r} onClick={() => setSelectedRoom(r)} style={{ padding: 10, borderRadius: 8, background: r === selectedRoom ? "#FFD700" : "#222", color: r === selectedRoom ? "black" : "white", border: "1px solid #444" }}>{r}</button>)}
          </div>
        </div>
      )}
    </div>
  );
} 
