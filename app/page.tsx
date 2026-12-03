"use client";
import { useEffect, useRef, useState } from "react";
import Peer from "peerjs";

export default function Home() {
  const [role, setRole] = useState<"none" | "teacher" | "student">("none");
  const [name, setName] = useState("");
  const [room, setRoom] = useState("1");
  const [joined, setJoined] = useState(false);
  const [peers, setPeers] = useState<{id: string, name: string, stream: MediaStream}[]>([]);
  const myVideoRef = useRef<HTMLVideoElement>(null);
  const myStreamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const peersRef = useRef<{[key: string]: any}>({});

  const cleanName = (n: string) => n.replace(/[^a-zA-Z0-9]/g, "") || "User";

  const join = async () => {
    if (!name.trim()) return alert("Enter your name");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      myStreamRef.current = stream;

      const safeName = cleanName(name);
      // TEACHER has a FIXED ID so students can always find him
      // STUDENT has a random ID
      const peerId = role === "teacher"
        ? `royal-room-${room}-teacher`
        : `royal-room-${room}-${safeName}-${Math.floor(Math.random()*10000)}`;

      const peer = new Peer(peerId);
      peerRef.current = peer;

      peer.on("open", () => {
        setJoined(true);
        // If I am a student, CALL THE TEACHER immediately
        if (role === "student") {
          const teacherId = `royal-room-${room}-teacher`;
          const call = peer.call(teacherId, stream);
          peersRef.current[teacherId] = call;
          call.on("stream", (remoteStream) => {
            addPeer(teacherId, remoteStream, "Teacher");
          });
          call.on("error", () => alert("Teacher not in Room " + room + " yet. Ask teacher to join first."));
        }
      });

      peer.on("call", (call) => {
        // Someone is calling me - ANSWER with my video
        call.answer(stream);
        call.on("stream", (remoteStream) => {
          // Get name from peerId
          const callerName = call.peer.includes("teacher") ? "Teacher" : call.peer;
          addPeer(call.peer, remoteStream, callerName);
        });
      });

      peer.on("error", (err: any) => {
        if (err.type === "unavailable-id") alert("Teacher already in this room. Choose another room.");
        else if (err.type === "peer-unavailable") alert("Teacher not in Room " + room + " yet. Teacher must join FIRST.");
        else console.log(err);
      });

      function addPeer(id: string, stream: MediaStream, peerName: string) {
        setPeers((prev) => {
          if (prev.find((p) => p.id === id)) return prev;
          return [...prev, { id, name: peerName, stream }];
        });
      }

    } catch (e) {
      alert("Camera blocked! Please Allow Camera in browser settings and refresh.");
    }
  };

  // Attach my own video AFTER I join (this fixes grey box)
  useEffect(() => {
    if (joined && myVideoRef.current && myStreamRef.current) {
      myVideoRef.current.srcObject = myStreamRef.current;
      myVideoRef.current.play().catch(()=>{});
    }
  }, [joined]);

  const leave = () => {
    peerRef.current?.destroy();
    myStreamRef.current?.getTracks().forEach((t) => t.stop());
    setJoined(false);
    setPeers([]);
    setRole("none");
  };

  if (!joined) {
    return (
      <div style={{ background: "black", color: "white", minHeight: "100vh", padding: 20, textAlign: "center" }}>
        <h1 style={{ color: "gold", fontSize: 34 }}>👑 ROYAL TUTORIAL</h1>
        <p>Live Classes • 15 Rooms</p>

        {role === "none" && (
          <div style={{ maxWidth: 400, margin: "30px auto", display: "flex", flexDirection: "column", gap: 15 }}>
            <p style={{ fontSize: 18 }}>Are you a Teacher or Student?</p>
            <button onClick={() => setRole("teacher")} style={{ padding: 20, background: "gold", color: "black", fontWeight: "bold", fontSize: 20, borderRadius: 12 }}>👩‍🏫 I AM TEACHER</button>
            <button onClick={() => setRole("student")} style={{ padding: 20, background: "#2563eb", color: "white", fontWeight: "bold", fontSize: 20, borderRadius: 12 }}>🧑‍🎓 I AM STUDENT</button>
          </div>
        )}

        {role !== "none" && (
          <div style={{ background: "#222", padding: 20, borderRadius: 12, maxWidth: 400, margin: "20px auto" }}>
            <h2>{role === "teacher" ? "👩‍🏫 Teacher Login" : "🧑‍🎓 Student Login"}</h2>
            <input placeholder="Your Name" value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%", padding: 12, marginBottom: 10, borderRadius: 8, color: "black" }} />
            <select value={room} onChange={(e) => setRoom(e.target.value)} style={{ width: "100%", padding: 12, marginBottom: 10, borderRadius: 8, color: "black" }}>
              {Array.from({ length: 15 }, (_, i) => <option key={i} value={String(i + 1)}>Room {i + 1}</option>)}
            </select>
            <button onClick={join} style={{ width: "100%", padding: 12, background: role === "teacher" ? "gold" : "#2563eb", color: role === "teacher" ? "black" : "white", fontWeight: "bold", borderRadius: 8 }}>
              {role === "teacher" ? "Start Class" : "Join Class"}
            </button>
            <button onClick={() => setRole("none")} style={{ marginTop: 10, background: "transparent", color: "#aaa", border: "none" }}>← Back</button>
            {role === "student" && <p style={{ color: "#fbbf24", fontSize: 13 }}>⚠️ Teacher must join Room {room} FIRST</p>}
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={{ background: "black", color: "white", minHeight: "100vh", padding: 20, textAlign: "center" }}>
      <h1 style={{ color: "gold" }}>👑 ROYAL TUTORIAL - Room {room}</h1>
      <p>✅ Joined as {role === "teacher" ? "Teacher" : "Student"} - {name} <button onClick={leave} style={{ background: "red", color: "white", padding: "6px 12px", borderRadius: 8, marginLeft: 10 }}>Leave</button></p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center" }}>
        <div><p>📹 You - {name}</p><video ref={myVideoRef} autoPlay muted playsInline style={{ width: 300, height: 200, background: "#333", borderRadius: 10 }} /></div>
        {peers.map((p) => <PeerVideo key={p.id} name={p.name} stream={p.stream} />)}
      </div>
      {peers.length === 0 && <p style={{ marginTop: 20, color: "#aaa" }}>{role === "teacher" ? "Waiting for students..." : "Connected to Teacher, waiting for video..."}</p>}
    </div>
  );
}

function PeerVideo({ name, stream }: { name: string, stream: MediaStream }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) { ref.current.srcObject = stream; ref.current.play().catch(()=>{}); }
  }, [stream]);
  return <div><p>👩‍🏫 {name}</p><video ref={ref} autoPlay playsInline style={{ width: 300, height: 200, background: "#333", borderRadius: 10 }} /></div>;
} 
