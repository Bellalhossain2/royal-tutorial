"use client";
import { useEffect, useRef, useState } from "react";
import Peer from "peerjs";
import { teacherOnline, teacherOffline, studentJoin, studentLeave, listenRooms } from "../lib/firebase";
function formatTime(t?: number | null) {
  if (!t) return "-";
  return new Date(t).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
function formatDuration(start?: number | null, end?: number | null) {
  if (!start || !end) return "";
  const totalSec = Math.floor((end - start) / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins} min ${secs} sec`;
}
export default function Home() {
  const [role, setRole] = useState<string>("none");
  const [name, setName] = useState<string>("");
  const [room, setRoom] = useState<string>("111");
  useEffect(() => {
    const p = JSON.parse(localStorage.getItem('royal_profile') || 'null')
    if (p) { setName(p.name); setRoom(p.room); setRole(p.role) }
  }, [])
  const [joined, setJoined] = useState(false);
  const [peers, setPeers] = useState<any[]>([]);
  const [muted, setMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [myRaised, setMyRaised] = useState(false);
  const [raisedHands, setRaisedHands] = useState<any>({});
  const [firebaseRooms, setFirebaseRooms] = useState<any>({});
  const [page, setPage] = useState(0);
useEffect(() => {
  const t = setInterval(() => setPage((p) => p + 1), 5000);
  return () => clearInterval(t);
}, []);
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
  const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
useEffect(() => {
  const unsub = listenRooms((rooms: any) => {
    setFirebaseRooms(rooms);
  });
  return () => unsub();
}, []);
  const myVideoRef = useRef<any>(null);
  const myStreamRef = useRef<any>(null);
  const peerRef = useRef<any>(null);
  const connectionsRef = useRef<any[]>([]);
  const dataConnRef = useRef<any>(null);
  const cleanName = (n: string) => n.replace(/[^a-zA-Z0-9]/g, "") || "User";
  const addPeer = (id: string, stream: any, peerName: string) => {
    setPeers((prev: any[]) => {
      const existing = prev.find((p: any) => p.id === id);
      if (existing) {
        if (existing.stream && stream) return prev;
        if (!stream) return prev;
        return prev.map((p: any) => p.id === id ? { ...p, stream, name: peerName || p.name } : p);
      }
      return [...prev, { id, name: peerName, stream }];
    });
  };
  const removePeer = (id: string) => {
    setPeers((prev: any[]) => prev.filter((p: any) => p.id !== id));
  };
  const join = async () => {
    if (!name.trim()) return alert("Enter your name");
    localStorage.setItem('royal_profile', JSON.stringify({name, room, role}))
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      myStreamRef.current = stream;
      const safeName = cleanName(name);
      const peerId = role === "teacher" ? "royal-room-" + room + "-teacher" : "royal-room-" + room + "-" + safeName + "-" + Math.floor(Math.random() * 10000);
      const peer = new Peer(peerId);
      peerRef.current = peer;
      peer.on("open", () => {
        setJoined(true);
          if (role === "teacher") {
    teacherOnline(room, name);
  } else {
    studentJoin(room, safeName, name);
  }
        if (role === "student") {
          const dc: any = peer.connect("royal-room-" + room + "-teacher");
          dc.on("open", () => {
            dataConnRef.current = dc;
            dc.send({ type: "join", name: cleanName(name) });
          });
          dc.on("data", (data: any) => {
            if (data?.type === "raise-hand") {
              setRaisedHands((prev: any) => ({ ...prev, [cleanName(data.name)]: data.raised }));
            }
            if (data?.type === "class-finished") {
              const nextId = String(Number(room) + 10)
              localStorage.setItem('royal_profile', JSON.stringify({name, room: nextId, role}))
              alert('Class ' + room + ' Complete! New ID: ' + nextId)
              window.location.reload()
            }
              if (data?.type === "mute-all") {
  setMuted(true);
  myStreamRef.current?.getAudioTracks().forEach((t: any) => (t.enabled = false));
              }
            if (data?.type === "unmute-all") {
  setMuted(false);
  myStreamRef.current?.getAudioTracks().forEach((t: any) => { t.enabled = true; });
}
          });
          const call: any = peer.call("royal-room-" + room + "-teacher", stream);
          call.on("stream", (remoteStream: any) => {
            addPeer("royal-room-" + room + "-teacher", remoteStream, "Teacher");
          });
          call.on("close", () => removePeer("royal-room-" + room + "-teacher"));
        }
      });
      peer.on("call", (call: any) => {
        call.answer(stream);
        call.on("stream", (remoteStream: any) => {
          const peerName = call.peer.includes("teacher") ? "Teacher" : call.peer;
          let displayName = peerName;
          const parts = call.peer.split("-");
          if (parts.length >= 4) displayName = parts[3];
          addPeer(call.peer, remoteStream, displayName);
        });
        call.on("close", () => removePeer(call.peer));
      });
      peer.on("connection", (conn: any) => {
          connectionsRef.current.push(conn);
        conn.on("open", () => {
          conn.on("data", (data: any) => {
            if (data?.type === "join") {
              setPeers((prev: any[]) => {
                if (prev.find((p: any) => p.id === conn.peer)) return prev;
                return [...prev, { id: conn.peer, name: cleanName(data.name), stream: null }];
              });
            }
            if (data?.type === "raise-hand") {
              setRaisedHands((prev: any) => ({ ...prev, [cleanName(data.name)]: data.raised }));
            }
          });
        });
           if (role === "teacher") {
            setTimeout(() => {
              try {
                const backCall: any = peer.call(conn.peer, stream);
                backCall.on("stream", (remoteStream: any) => {
                  let displayName = conn.peer;
                  const parts = conn.peer.split("-");
                  if (parts.length >= 4) displayName = parts[3];
                  addPeer(conn.peer, remoteStream, displayName);
                });
              } catch (e) {}
            }, 500);
          }
        conn.on("close", () => removePeer(conn.peer));
      });
    } catch (e: any) {
      alert("Camera / Mic blocked: " + e.message);
    }
  };
  useEffect(() => {
    if (joined && myVideoRef.current && myStreamRef.current) {
      myVideoRef.current.srcObject = myStreamRef.current;
      myVideoRef.current.muted = true;
      myVideoRef.current.play().catch(() => {});
    }
  }, [joined]);
  const toggleRaise = () => {
    const next = !myRaised;
    setMyRaised(next);
    if (role === "student" && dataConnRef.current) {
      try { dataConnRef.current.send({ type: "raise-hand", name: cleanName(name || "Student"), raised: next }); } catch (e) {}
    }
    if (role === "teacher") {
      setRaisedHands((prev: any) => ({ ...prev, [cleanName(name || "Teacher")]: next }));
    }
  };
const leave = async () => {
  if (role === "teacher") {
    connectionsRef.current.forEach((c:any) => { try { c.send({type:"class-finished"}) } catch(e){} })
  }
  try {
    if (role === "teacher") {
      await teacherOffline(room);
    } else if (role === "student") {
      const safeId = name.replace(/[^a-zA-Z0-9_-]/g, "_");
      await studentLeave(room, safeId);
    }
  } catch (e) {}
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
    const [allMuted, setAllMuted] = useState(false);
const toggleMuteAll = () => {
  const next = !allMuted;
  setAllMuted(next);
  connectionsRef.current.forEach((conn: any) => {
    try { conn.send({ type: next ? "mute-all" : "unmute-all" }); } catch (e) {}
  });
};
  const toggleCam = () => {
    if (myStreamRef.current) {
      myStreamRef.current.getVideoTracks().forEach((tr: any) => tr.enabled = camOff);
      setCamOff(!camOff);
    }
  };
  const toggleProjector = async () => {
  try {
    await document.documentElement.requestFullscreen();
  } catch (e) {}
  try {
    // @ts-ignore
    await navigator.wakeLock.request("screen");
  } catch (e) {}
};const toggleCast = async () => {
  try { await document.documentElement.requestFullscreen(); } catch (e) {}
  try { // @ts-ignore
    await navigator.wakeLock.request("screen"); } catch (e) {}
  alert("Cast TV:\nAndroid: Swipe down - Tap Cast - Select TV\n iPhone: Swipe down - Tap Screen Mirroring - Select TV\nVideo will come on TV!");
};
  if (!joined) {
    return (
      <div style={{ minHeight: "100vh", background: "#111", color: "white", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
        <div style={{ width: "100%", maxWidth: 400, background: "#1e1e1e", padding: 24, borderRadius: 16, boxShadow:"0 0 0 3px #FFC0CB, 0 0 0 7px #9966CC, 0 0 0  11px #000080"}}>
          <h1 style={{ textAlign: "center", margin: "0 0 20px" }}>Royal Class</h1>
          <label>Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" style={{ width: "100%", padding: 12, margin: "6px 0 14px", borderRadius: 8, border: "none", boxSizing: "border-box" }} />
          <label>Class ID</label>
          <select value={room} onChange={(e) => setRoom(e.target.value)} style={{ width: "100%", padding: 12, margin: "6px 0 14px", borderRadius: 8, border: "none", boxSizing: "border-box" }}>
            {['111','121','131','141','151','112','122','132','142','152','113','123','132','142','113','123','133','143','153','114','124','134','144','154','115','125','135','145','155','116',126','136',146','156','117','127','137','147','157','118','128','138','148','158','119','129','139','149','159','1110','1210','1310','1410','1510','1111','1211','1311','1411','1511','1112','1212','1312','1412','1512','1113','1213','1313','1413','1513','].map(id => <option key={id} value={id}>Class ID {id}</option>)}
          </select>
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={() => { setRole("teacher"); }} style={{ flex: 1, padding: 12, borderRadius: 8, border: role === "teacher" ? "2px solid #22c55e" : "2px solid #333", background: role === "teacher" ? "#22c55e" : "#333", color: "white", cursor: "pointer" }}>Teacher</button>
            <button onClick={() => { setRole("student"); }} style={{ flex: 1, padding: 12, borderRadius: 8, border: role === "student" ? "2px solid #3b82f6" : "2px solid #333", background: role === "student" ? "#3b82f6" : "#333", color: "white", cursor: "pointer" }}>Student</button>
          </div>
          <button onClick={() => { if (role === "none") return alert("Select Teacher or Student"); join(); }} style={{ width: "100%", padding: 14, marginTop: 16, borderRadius: 8, border: "none", background: "#facc15", color: "black", fontWeight: "bold", cursor: "pointer" }}>
            {role === "teacher" ? "Start Class" : "Join Class"}
          </button>
        </div>
      </div>
    );
  }
  const teacherPeer = peers.find((p: any) => p.id.includes("teacher"));
  const studentPeers = peers.filter((p: any) => !p.id.includes("teacher"));
  const totalPages = Math.max(1, Math.ceil(studentPeers.length / 4));
const safePage = page % totalPages;
const visibleStudents = studentPeers.slice(safePage * 4, safePage * 4 + 4);
  return (
    <div style={{ minHeight: "100vh", background: "#111", color: "white", padding: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ margin: 0 }}>Royal Class - Room {room} ({role})</h2>
        <button onClick={leave} style={{ background: "#ef4444", color: "white", border: "none", padding: "8px 16px", borderRadius: 8, cursor: "pointer" }}>Leave</button>
      </div>
{firebaseRooms[room]?.teacher && (
  <div style={{ background: "#222", padding: "10px 14px", borderRadius: 10, marginTop: 12, fontSize: 14 }}>
    <div>Started: {formatTime(firebaseRooms[room]?.teacher?.startedAt)}</div>
    {firebaseRooms[room]?.teacher?.online ? (
      <div>Elapsed: {formatDuration(firebaseRooms[room]?.teacher?.startedAt, now)}</div>
    ) : (
      <>
        <div>Ended: {formatTime(firebaseRooms[room]?.teacher?.endedAt)}</div>
        <div>Duration: {formatDuration(firebaseRooms[room]?.teacher?.startedAt, firebaseRooms[room]?.teacher?.endedAt)}</div>
      </>
    )}
  </div>
)}
      <div style={{ display: "flex", gap: 12, marginTop: 12, alignItems: "flex-start" }}>
        <div style={{ flex: 2 }}>
          {role === "teacher" ? (
            <div style={{ background: "#222", borderRadius: 10, overflow: "hidden", height: 600, position: "relative",boxShadow: "inset 0 0 0 3px #FFC0CB, 0 0 0 7px #9966CC, 0 0 0 11px #000080"}}>
              <p style={{ position: "absolute", top: 5, left: 8, zIndex: 2, background: "black", padding: "2px 8px", borderRadius: 10, fontSize: 12, margin: 0 }}>You - {name} {myRaised ? "✋" : ""}</p>
              <video ref={myVideoRef} autoPlay playsInline muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              <div style={{ position: "absolute",inset: 0,borderRadius: 10, boxShadow: "inset 0 0 0 3px #FFC0CB,inset 0 0 0 7px #9966CC,inset 0 0 0 11px #000080",pointerEvents:"none"}}/>
              </div>
          ) : teacherPeer ? (
            <div style={{ background: "#222", borderRadius: 10, overflow: "hidden", height: 600, position: "relative",boxShadow: "inset 0 0 0 3px #FFC0CB, 0 0 0 7px #9966CC, 0 0 0 11px #000080"}}>
              <p style={{ position: "absolute", top: 5, left: 8, zIndex: 2, background: "black", padding: "2px 8px", borderRadius: 10, fontSize: 12, margin: 0 }}>Teacher</p>
              <PeerVideoFull stream={teacherPeer.stream} />
               <div style={{ position: "absolute",inset: 0,borderRadius: 10, boxShadow: "inset 0 0 0 3px #FFC0CB,inset 0 0 0 7px #9966CC,inset 0 0 0 11px #000080",pointerEvents:"none"}}/>
                 </div>
          ) : (
            <div style={{ background: "#222", borderRadius: 10, height: 600, display: "flex", alignItems: "center", justifyContent: "center",boxShadow: "inset 0 0 0 3px #FFC0CB, 0 0 0 7px #9966CC, 0 0 0 11PX #000080"}}>Waiting for Teacher...</div>
          )}
          <video ref={role === "student" ? myVideoRef : undefined} autoPlay playsInline muted style={{ display: "none" }} />
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
          {role === "student" && (
            <div style={{ background: "#222", borderRadius: 10, overflow: "hidden", height: 180, position: "relative",boxShadow: "inset 0 0 0 3px #FFC0CB, 0 0 0 7px #9966CC, 0 0 0 11px #000080,inset 0 0 0 3px #FFC0CB, inset 0 0 0 7px #9966CC,inset 0 0 0 11px #000080"}}>
              <p style={{ position: "absolute", top: 5, left: 8, zIndex: 2, background: "black", padding: "2px 8px", borderRadius: 10, fontSize: 12, margin: 0 }}>You - {name} {myRaised ? "✋" : ""}</p>
              <video ref={myVideoRef} autoPlay playsInline muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
               <div style={{ position: "absolute",inset: 0,borderRadius: 10, boxShadow: "inset 0 0 0 3px #FFC0CB,inset 0 0 0 7px #9966CC,inset 0 0 0 11px #000080",pointerEvents:"none"}}/>
               </div>
          )}
          {role === "teacher" && (
            <>
              <p style={{ margin: 0, fontWeight: "bold" }}>Students ({studentPeers.length})</p>
              {visibleStudents.map((p: any) => (
                <div key={p.id} style={{ background: "#222", borderRadius: 10, overflow: "hidden", height: 180, position: "relative",boxShadow: "inset 0 0 0 3px #FFC0CB, 0 0 0 7px #9966CC, 0 0 0 11px #000080"}}>
                  <p style={{ position: "absolute", top: 5, left: 8, zIndex: 2, background: "black", padding: "2px 8px", borderRadius: 10, fontSize: 12, margin: 0 }}>{raisedHands[cleanName(p.name)] ? "✋ " : ""}{p.name}</p>
                  <PeerVideoSmall stream={p.stream} />
                   <div style={{ position: "absolute",inset: 0,borderRadius: 10, boxShadow: "inset 0 0 0 3px #FFC0CB,inset 0 0 0 7px #9966CC,inset 0 0 0 11px #000080",pointerEvents:"none"}}/>
                     </div>
              ))}
              {studentPeers.length > 4 && (
  <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "center" }}>
    <button onClick={() => setPage(page - 1)} style={{ padding: "6px 12px", borderRadius: 8, border: "none", background: "#333", color: "white", cursor: "pointer" }}>◀ Prev</button>
    <span>{safePage + 1} / {totalPages}</span>
    <button onClick={() => setPage(page + 1)} style={{ padding: "6px 12px", borderRadius: 8, border: "none", background: "#333", color: "white", cursor: "pointer" }}>Next ▶</button>
  </div>
)}
              {studentPeers.length === 0 && <div style={{ background: "#222", borderRadius: 10, height: 180, display: "flex", alignItems: "center", justifyContent: "center" }}>No students yet</div>}
            </>
          )}
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 16, flexWrap: "wrap" }}>
        <button onClick={toggleMute} style={{ padding: "10px 16px", borderRadius: 999, border: "none", background:"linear-gradient(90deg,#FFC0CB,#FF0000)", color: "white", cursor: "pointer" }}>{muted ? "Unmute" : "Mute"}</button>
        <button onClick={toggleCam} style={{ padding: "10px 16px", borderRadius: 999, border: "none", background:"linear-gradient(90deg,#9966CC,#36454F)", color: "white", cursor: "pointer" }}>{camOff ? "Camera On" : "Camera Off"}</button>
        <button onClick={toggleRaise} style={{ padding: "10px 16px", borderRadius: 999, border: "none", background:"linear-gradient(90deg,#AA4157,#000080)", color: "white", fontWeight: "bold", cursor: "pointer" }}>{myRaised ? "✋ Lower Hand" : "✋ Raise Hand"}</button>
        {role === "teacher" && (<button onClick={toggleMuteAll} style={{ padding: "10px 16px", borderRadius: 999, border: "none", background: "#ef4444", color: "white", cursor: "pointer" }}>{allMuted ? "🔈 Unmute All" : "🔇 Mute All"}</button>)}       </div>
      <button onClick={toggleProjector} style={{ padding: "10px 16px", borderRadius: 999, border: "none", background: "#2563eb", color: "white", cursor: "pointer" }}>
  📽️ Projector Mode
</button>
      <button onClick={toggleCast} style={{ padding: "10px 16px", borderRadius: 999, border: "none", background: "#9333ea", color: "white", cursor: "pointer", marginLeft: 10 }}>
  📺 Cast TV
</button>
          {role === "teacher" && (
            <>
              {Object.keys(raisedHands).filter((k: any) => raisedHands[k]).length > 0 && (
                <div style={{ position: "fixed", top: 60, left: "50%", transform: "translateX(-50%)", zIndex: 9999, background: "#facc15", color: "black", padding: "10px 18px", borderRadius: 999, fontWeight: "bold", boxShadow: "0 4px 12px rgba(0,0,0,0.3)" }}>
                  ✋ Hands Raised: {Object.keys(raisedHands).filter((k: any) => raisedHands[k]).join(", ")}
                </div>
              )}
            </>
          )}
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
