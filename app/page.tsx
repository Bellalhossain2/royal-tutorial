"use client";
import { useEffect, useRef, useState } from "react";
import Peer from "peerjs";

export default function Home() {
  const [role, setRole] = useState<string>("none");
  const [name, setName] = useState<string>("");
  const [room, setRoom] = useState<string>("1");
  const [joined, setJoined] = useState(false);
  const [peers, setPeers] = useState<any[]>([]);
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [myRaised, setMyRaised] = useState(false);
  const [raisedHands, setRaisedHands] = useState<any>({});
  const myVideoRef = useRef<any>(null);
  const myStreamRef = useRef<any>(null);
  const peerRef = useRef<any>(null);
  const dataConnRef = useRef<any>(null);

  const cleanName = (n: string) => n.replace(/[^a-zA-Z0-9]/g, "") || "User";

  const addPeer = (id: string, stream: any, peerName: string) => {
    setPeers((prev: any[]) => {
      if (prev.find((p: any) => p.id === id)) return prev;
      return [...prev, { id, name: peerName, stream }];
    });
  };

  const join = async () => {
    if (!name.trim()) return alert("Enter your name");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      myStreamRef.current = stream;
      const safeName = cleanName(name);
      const peerId = role === "teacher" ? "royal-room-" + room + "-teacher" : "royal-room-" + room + "-" + safeName + "-" + Math.floor(Math.random() * 10000);
      const peer = new Peer(peerId);
      peerRef.current = peer;
      peer.on("open", () => {
        setJoined(true);
        if (role === "student") {
          const dc: any = peer.connect("royal-room-" + room + "-teacher");
          dc.on("open", () => { dataConnRef.current = dc; });
          const call = peer.call("royal-room-" + room + "-teacher", stream);
          call.on("stream", (s: any) => addPeer("royal-room-" + room + "-teacher", s, "Teacher"));
        }
      });
      peer.on("connection", (conn: any) => {
        conn.on("data", (d: any) => {
          if (d && d.type === "raise-hand") {
            setRaisedHands((prev: any) => ({ ...prev, [d.name]: d.raised }));
          }
        });
      });
      peer.on("call", (call: any) => {
        call.answer(stream);
        call.on("stream", (s: any) => {
          const parts = call.peer.split("-");
          const niceName = call.peer.includes("teacher") ? "Teacher" : (parts[3] || call.peer);
          addPeer(call.peer, s, niceName);
        });
      });
      peer.on("error", (err: any) => {
        if (err.type === "peer-unavailable") alert("Teacher must join Room " + room + " FIRST");
      });
    } catch (e) {
      alert("Camera blocked! Allow Camera and refresh.");
    }
  };

  useEffect(() => {
    if (joined && myVideoRef.current && myStreamRef.current) {
      myVideoRef.current.srcObject = myStreamRef.current;
      myVideoRef.current.play().catch(() => {});
    }
  }, [joined]);

  const toggleRaise = () => {
    const next = !myRaised;
    setMyRaised(next);
    if (role === "student" && dataConnRef.current) {
      try { dataConnRef.current.send({ type: "raise-hand", name: name || "Student", raised: next }); } catch (e) {}
    }
    if (role === "teacher") {
      setRaisedHands((prev: any) => ({ ...prev, [name || "Teacher"]: next }));
    }
  };

  const leave = () => {
    peerRef.current?.destroy();
    myStreamRef.current?.getTracks().forEach((t: any) => t.stop());
    setJoined(false); setPeers([]); setRole("none");
    setMyRaised(false); setRaisedHands({});
  };

  const toggleMute = () => {
    if (myStreamRef.current) {
      myStreamRef.current.getAudioTracks().forEach((tr: any) => tr.enabled = muted);
      setMuted(!muted);
    }
  };

  const toggleCam = () => {
    if (myStreamRef.current) {
      myStreamRef.current.getVideoTracks().forEach((tr: any) => tr.enabled = camOff);
      setCamOff(!camOff);
    }
  };

  if (!joined) {
    return (
      <div style={{ background: "black", color: "white", minHeight: "100vh", padding: 20, textAlign: "center" }}>
        <h1 style={{ color: "gold", fontSize: 34 }}>👑 ROYAL TUTORIAL</h1>
        <p>Live Classes - 15 Rooms</p>
        {role === "none" && (
          <div style={{ maxWidth: 400, margin: "30px auto", display: "flex", flexDirection: "column", gap: 15 }}>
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
            <button onClick={join} style={{ width: "100%", padding: 12, background: role === "teacher" ? "gold" : "#2563eb", color: role === "teacher" ? "black" : "white", fontWeight: "bold", borderRadius: 8 }}>{role === "teacher" ? "Start Class" : "Join Class"}</button>
            <button onClick={() => setRole("none")} style={{ marginTop: 10, background: "transparent", color: "#aaa", border: "none" }}>← Back</button>
          </div>
        )}
      </div>
    );
  }

  const teacherPeer = peers.find((p: any) => p.id.includes("teacher"));
  const studentPeers = peers.filter((p: any) => !p.id.includes("teacher"));

  return (
    <div style={{ background: "black", color: "white", minHeight: "100vh", padding: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ color: "gold", margin: 0 }}>👑 ROYAL - Room {room}</h2>
        <button onClick={toggleMute} style={{ background: muted ? "red" : "#333", color: "white", padding: "8px 14px", borderRadius: 8, border: "none", cursor: "pointer" }}>{muted ? "Unmute 🎙️" : "Mute 🔇"}</button>
        <button onClick={toggleCam} style={{ background: camOff ? "red" : "#333", color: "white", padding: "8px 14px", borderRadius: 8, border: "none", cursor: "pointer" }}>{camOff ? "Camera On 📷" : "Camera Off 🚫"}</button>
        <button onClick={leave} style={{ background: "red", color: "white", padding: "8px 14px", borderRadius: 8 }}>Leave</button>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 10, height: "calc(100vh - 70px)" }}>
        <div style={{ flex: 2, background: "#111", borderRadius: 12, border: "2px solid gold", overflow: "hidden", position: "relative" }}>
          <p style={{ position: "absolute", top: 8, left: 10, zIndex: 2, background: "gold", color: "black", padding: "4px 10px", borderRadius: 20, fontWeight: "bold", margin: 0 }}>👩‍🏫 {role === "teacher" ? "Teacher - You (" + name + ")" : "Teacher"}</p>
          {role === "teacher" ? <video ref={myVideoRef} autoPlay muted playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          : teacherPeer ? <PeerVideoFull stream={teacherPeer.stream} />
          : <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#aaa" }}>Waiting for Teacher...</div>}
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10, overflowY: "auto" }}>
          <p style={{ margin: 0, color: "#aaa", textAlign: "center" }}>🧑‍🎓 Students</p>
          {role === "student" && (
            <div style={{ background: "#222", borderRadius: 10, overflow: "hidden", height: 160, position: "relative" }}>
              <p style={{ position: "absolute", top: 5, left: 8, zIndex: 2, background: "black", padding: "2px 8px", borderRadius: 10, fontSize: 12, margin: 0 }}>You - {name}</p>
              <video ref={myVideoRef} autoPlay muted playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
                )}
          {joined && (
            <>
              <div style={{ position: "fixed", bottom: 20, right: 20, zIndex: 9999, display: "flex", gap: 10, alignItems: "center" }}>
                <button onClick={toggleRaise} style={{ padding: "12px 18px", borderRadius: 999, background: myRaised ? "#facc15" : "white", color: "black", border: "2px solid #000", fontWeight: "bold", fontSize: 16, cursor: "pointer", boxShadow: "0 4px 12px rgba(0,0,0,0.3)" }}>{myRaised ? "✋ Lower Hand" : "✋ Raise Hand"}</button>
              </div>
              {Object.keys(raisedHands).filter((k: any) => raisedHands[k]).length > 0 && (
                <div style={{ position: "fixed", top: 60, left: "50%", transform: "translateX(-50%)", zIndex: 9999, background: "#facc15", color: "black", padding: "10px 18px", borderRadius: 999, fontWeight: "bold", boxShadow: "0 4px 12px rgba(0,0,0,0.3)" }}>
                  ✋ Hands Raised: {Object.keys(raisedHands).filter((k: any) => raisedHands[k]).join(", ")}
                </div>
              )}
            </>
          )}
          {studentPeers.map((p: any) => (
            <div key={p.id} style={{ background: "#222", borderRadius: 10, overflow: "hidden", height: 160, position: "relative" }}>
              <p style={{ position: "absolute", top: 5, left: 8, zIndex: 2, background: "black", padding: "2px 8px", borderRadius: 10, fontSize: 12, margin: 0 }}>{raisedHands[p.name] ? "✋ " : ""}{p.name}</p>               <PeerVideoSmall stream={p.stream} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PeerVideoFull({ stream }: any) {
  const ref = useRef<any>(null);
  useEffect(() => { if (ref.current) { ref.current.srcObject = stream; ref.current.play().catch(() => {}); } }, [stream]);
  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <video ref={ref} autoPlay playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      <button onClick={(e) => { e.stopPropagation(); const el = (e.target as any).parentElement; if (document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen(); }} style={{ position: "absolute", top: 5, right: 5, zIndex: 5, background: "black", color: "white", border: "none", borderRadius: 6, padding: "4px 8px", cursor: "pointer" }}>⛶</button>
    </div>
  );
}

function PeerVideoSmall({ stream }: any) {
  const ref = useRef<any>(null);
  useEffect(() => {
    const v = ref.current;
    if (v && stream) {
      v.srcObject = stream;
      v.muted = false;
      const p = v.play();
      if (p) p.catch(() => {});
      const t = setTimeout(() => { v.play().catch(() => {}); }, 500);
      return () => clearTimeout(t);
    }
  }, [stream]);
  return (
    <div style={{ position: "relative", width: "100%", height: "100%", background: "#000" }}>
      <video ref={ref} autoPlay playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      <button onClick={(e) => { e.stopPropagation(); const el = (e.target as any).parentElement; if (document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen(); }} style={{ position: "absolute", top: 5, right: 5, zIndex: 5, background: "black", color: "white", border: "none", borderRadius: 6, padding: "4px 8px", cursor: "pointer" }}>⛶</button>
    </div>
  );
} 
