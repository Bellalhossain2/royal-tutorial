"use client";
import { useEffect, useRef, useState } from "react";
import Peer from "peerjs";
import { teacherOnline, teacherOffline, studentJoin, studentLeave, listenRooms } from "../lib/firebase";

const CLASS_IDS: any = {
1:[111,121,131,141],
2:[211,221,231,241],
3:[311,321,331,341,351,361],
4:[411,421,431,441,451,461],
5:[511,521,531,541,551,561],
6:[611,621,631,641,651,661,671,681],
8:[811,821,831,841,851,861,871],
9:[911,921,931,941,951,961,971,981],
10:[1011,1021,1031,1041,1051,1061,1071,1081],
11:[1111,1121,1131,1141,1151,1161,1171,1181],
12:[1211,1221,1231,1241,1251,1261,1271,1281],
13:[1311,1321,1331,1341,1351,1361,1371,1381],
14:[1411,1421,1431,1441,1451,1461,1471,1481]
};
const getNextId = (cur:any, cls:any) => {
 const c = String(cls);
 const rest = String(cur).slice(c.length);
 const h = Number(rest[0] || 1);
 const d = Number(rest.slice(1) || 1);
 const max = Number(cls) <= 2 ? 4 : Number(cls) <= 5 ? 5 : 8;
 if (h < max) return `${c}${h + 1}${d}`;
 return `${c}1${d + 1}`;
}; const FRAME = "inset 0 0 0 3px #FFC0CB,inset 0 0 0 7px #9966CC,inset 0 0 0 11px #000080";

function formatTime(t?: number | null) {
 if (!t) return "-";
 return new Date(t).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
function formatDuration(start?: number | null, end?: number | null) {
 if (!start || !end) return "";
 const totalSec = Math.floor((end - start) / 1000);
 return `${Math.floor(totalSec / 60)} min ${totalSec % 60} sec`;
}

export default function Home() {
 const [role, setRole] = useState<string>("none");
 const [name, setName] = useState<string>("");
 const [room, setRoom] = useState<string>("111");
 const [classNum, setClassNum] = useState<string>("1");
 const [isTeacherOnline, setIsTeacherOnline] = useState(false); 
 useEffect(() => {
   const p = JSON.parse(localStorage.getItem('royal_profile') || 'null')
   if (p) {
     setName(p.name); setRoom(p.room); setRole(p.role);
     const c = String(Math.floor(Number(p.room) / 100) || 1);
     setClassNum(CLASS_IDS[c] ? c : "1");
   }
 }, [])
 useEffect(() => {
 if (role !== "student") return;
 let alive = true;
 const pp:any = new Peer("ping-" + Math.random().toString(36).slice(2,9));
 const tick = () => {
   if (!alive || !pp.open) return;
   const c:any = pp.connect("royal-room-" + room + "-teacher", { reliable:true, metadata:{ping:true} });
   const to = setTimeout(() => { try{c.close();}catch(e){} setIsTeacherOnline(false); }, 2500);
   c.on("open", () => c.send({ type:"ping-teacher" }));
   c.on("data", (d:any) => {
     if (d?.type === "teacher-alive") {
       clearTimeout(to);
       setIsTeacherOnline(true);
       try{c.close();}catch(e){}
     }
   });
   c.on("error", () => { clearTimeout(to); setIsTeacherOnline(false); });
 };
 const t = setInterval(tick, 4000);
 pp.on("open", tick);
 return () => { alive=false; clearInterval(t); try{pp.destroy();}catch(e){} setIsTeacherOnline(false); };
}, [role, room,]);
   const changeClass = (c: string) => { setClassNum(c); setRoom(String(CLASS_IDS[c][0])); };

 const [joined, setJoined] = useState(false);
 const [peers, setPeers] = useState<any[]>([]);
 const [muted, setMuted] = useState(false);
 const [camOff, setCamOff] = useState(false);
 const [myRaised, setMyRaised] = useState(false);
 const [raisedHands, setRaisedHands] = useState<any>({});
 const [firebaseRooms, setFirebaseRooms] = useState<any>({});
 const [page, setPage] = useState(0);
 useEffect(() => { const t = setInterval(() => setPage((p) => p + 1), 5000); return () => clearInterval(t); }, []);
 const [now, setNow] = useState(0);
 useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
 useEffect(() => { const unsub = listenRooms((rooms: any) => setFirebaseRooms(rooms)); return () => unsub(); }, []);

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
 const removePeer = (id: string) => setPeers((prev: any[]) => prev.filter((p: any) => p.id !== id));

 const join = async () => {
   if (!name.trim()) return alert("Enter your name");
   localStorage.setItem('royal_profile', JSON.stringify({name, room, role, classNum}))
   try {
     const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
     myStreamRef.current = stream;
     const safeName = cleanName(name);
     const peerId = role === "teacher" ? "royal-room-" + room + "-teacher" : "royal-room-" + room + "-" + safeName + "-" + Math.floor(Math.random() * 10000);
     const peer = new Peer(peerId);
     peerRef.current = peer;
     peer.on("open", () => {
       setJoined(true);
       if (role === "teacher") teacherOnline(room, name); else studentJoin(room, safeName, name);
       if (role === "student") {
         const dc: any = peer.connect("royal-room-" + room + "-teacher");
         dc.on("open", () => { dataConnRef.current = dc; dc.send({ type: "join", name: cleanName(name) }); });
         dc.on("data", (data: any) => {
           if (data?.type === "raise-hand") setRaisedHands((prev: any) => ({ ...prev, [cleanName(data.name)]: data.raised }));
           if (data?.type === "class-finished") {
             const nextId = getNextId(room,classNum);
             localStorage.setItem('royal_profile', JSON.stringify({name, room: nextId, role, classNum}));
             alert('Class ' + classNum + ' ID ' + room + ' Complete! New ID: ' + nextId);
             window.location.reload();
           }
           if (data?.type === "mute-all") { setMuted(true); myStreamRef.current?.getAudioTracks().forEach((t: any) => t.enabled = false); }
           if (data?.type === "unmute-all") { setMuted(false); myStreamRef.current?.getAudioTracks().forEach((t: any) => t.enabled = true); }
           if (data?.type === "my-mute") {
 document.querySelectorAll("video").forEach((v:any) => { v.muted = data.muted; });
}
         });
         const call: any = peer.call("royal-room-" + room + "-teacher", stream);
         call.on("stream", (rs: any) => addPeer("royal-room-" + room + "-teacher", rs, "Teacher"));
         call.on("close", () => removePeer("royal-room-" + room + "-teacher"));
       }
     });
     peer.on("call", (call: any) => {
       call.answer(stream);
       call.on("stream", (rs: any) => {
         let dn = call.peer.includes("teacher") ? "Teacher" : call.peer;
         const parts = call.peer.split("-");
         if (parts.length >= 4) dn = parts[3];
         addPeer(call.peer, rs, dn);
       });
       call.on("close", () => removePeer(call.peer));
     });
     peer.on("connection", (conn: any) => {
       if ((conn as any).metadata?.ping) {
 conn.on("open", () => {
   conn.on("data", (data:any) => {
     if (data?.type === "ping-teacher") {
       try { conn.send({ type:"teacher-alive" }); } catch(e) {}
       setTimeout(() => { try{conn.close();}catch(e){} }, 300);
     }
   });
 });
 return;
}
       connectionsRef.current.push(conn);
       conn.on("open", () => {
         conn.on("data", (data: any) => {
           if (data?.type === "join") setPeers((prev: any[]) => prev.find((p: any) => p.id === conn.peer) ? prev : [...prev, { id: conn.peer, name: cleanName(data.name), stream: null }]);
           if (data?.type === "raise-hand") setRaisedHands((prev: any) => ({ ...prev, [cleanName(data.name)]: data.raised }));
         });
       });
       if (role === "teacher") setTimeout(() => {
         try {
           const backCall: any = peer.call(conn.peer, stream);
           backCall.on("stream", (rs: any) => {
             let dn = conn.peer; const parts = conn.peer.split("-");
             if (parts.length >= 4) dn = parts[3];
             addPeer(conn.peer, rs, dn);
           });
         } catch (e) {}
       }, 500);
       conn.on("close", () => removePeer(conn.peer));
     });
   } catch (e: any) { alert("Camera / Mic blocked: " + e.message); }
 };

 useEffect(() => {
   if (joined && myVideoRef.current && myStreamRef.current) {
     myVideoRef.current.srcObject = myStreamRef.current;
     myVideoRef.current.muted = true;
     myVideoRef.current.play().catch(() => {});
   }
 }, [joined]);

 const toggleRaise = () => {
   const next = !myRaised; setMyRaised(next);
   if (role === "student" && dataConnRef.current) try { dataConnRef.current.send({ type: "raise-hand", name: cleanName(name || "Student"), raised: next }); } catch (e) {}
   if (role === "teacher") setRaisedHands((prev: any) => ({ ...prev, [cleanName(name || "Teacher")]: next }));
 };

 const leave = async () => {
   if (role === "teacher") connectionsRef.current.forEach((c:any) => { try { c.send({type:"class-finished"}) } catch(e){} });
   try {
     if (role === "teacher") await teacherOffline(room);
     else if (role === "student") await studentLeave(room, name.replace(/[^a-zA-Z0-9_-]/g, "_"));
   } catch (e) {}
   peerRef.current?.destroy();
   myStreamRef.current?.getTracks().forEach((t: any) => t.stop());
   setJoined(false); setPeers([]); setRole("none"); setMyRaised(false); setRaisedHands({});
 };
const toggleMute = () => {
 const next = !muted;
 setMuted(next);
 myStreamRef.current?.getAudioTracks().forEach((tr: any) => tr.enabled = !next);
 if (role === "student" && dataConnRef.current) {
   try { dataConnRef.current.send({ type: "my-mute", name: cleanName(name), muted: next }); } catch(e) {}
 }
 if (role === "teacher") {
   connectionsRef.current.forEach((c:any) => { try { c.send({ type: "my-mute", name: "Teacher", muted: next }); } catch(e){} });
 }
};
 const [allMuted, setAllMuted] = useState(false);
 const toggleMuteAll = () => {
   const next = !allMuted; setAllMuted(next);
   connectionsRef.current.forEach((conn: any) => { try { conn.send({ type: next ? "mute-all" : "unmute-all" }); } catch (e) {} });
 };
 const toggleCam = () => {
   const next = !camOff;
   setCamOff(next);
   myStreamRef.current?.getVideoTracks().forEach((tr: any) => tr.enabled = !next);
 };
 const toggleProjector = async () => {
   try { await document.documentElement.requestFullscreen(); } catch (e) {}
   try { await (navigator as any).wakeLock.request("screen"); } catch (e) {}
 };
 const toggleCast = async () => {
   try { await document.documentElement.requestFullscreen(); } catch (e) {}
   try { await (navigator as any).wakeLock.request("screen"); } catch (e) {}
   alert("Cast TV:\nAndroid: Swipe down - Tap Cast - Select TV\n iPhone: Swipe down - Tap Screen Mirroring - Select TV\nVideo will come on TV!");
 };

 const currentIds = [...(CLASS_IDS[classNum] || [111])];
 if (!currentIds.includes(Number(room))) currentIds.push(Number(room));
 const frameDiv = <div style={{ position: "absolute", inset: 0, borderRadius: 10, boxShadow: FRAME, pointerEvents: "none", zIndex: 3 }} />;

 if (!joined) {
   return (
     <div style={{ minHeight: "100vh", background: "#111", color: "white", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
       <div style={{ width: "100%", maxWidth: 400, background: "#1e1e1e", padding: 24, borderRadius: 16, boxShadow:"0 0 0 3px #FFC0CB, 0 0 0 7px #9966CC, 0 0 0 11px #000080"}}>
         <h1 style={{ textAlign: "center", margin: "0 0 20px" }}>Royal Class</h1>
         <label>Name</label>
         <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" style={{ width: "100%", padding: 12, margin: "6px 0 14px", borderRadius: 8, border: "none", boxSizing: "border-box" }} />
         <label>Class</label>
         <select value={classNum} onChange={(e) => changeClass(e.target.value)} style={{ width: "100%", padding: 12, margin: "6px 0 14px", borderRadius: 8, border: "none", boxSizing: "border-box" }}>
           {Object.keys(CLASS_IDS).map(c => <option key={c} value={c}>Class {c}</option>)}
         </select>
         <label>Class ID</label>
         <select value={room} onChange={(e) => setRoom(e.target.value)} style={{ width: "100%", padding: 12, margin: "6px 0 14px", borderRadius: 8, border: "none", boxSizing: "border-box" }}>
           {currentIds.map((id: any) => <option key={id} value={id}>Class ID {id}</option>)}
         </select>
         {role === "student" && (
 <div style={{textAlign:"center", margin:"10px 0", fontWeight:"bold"}}>
   {isTeacherOnline ? "🟢 Teacher Online - Join Now" : "🔴 Teacher Offline - Waiting"}
 </div>
)}
         <div style={{ display: "flex", gap: 10 }}>
           <button onClick={() => setRole("teacher")} style={{ flex: 1, padding: 12, borderRadius: 8, border: role === "teacher" ? "2px solid #22c55e" : "2px solid #333", background: role === "teacher" ? "#22c55e" : "#333", color: "white", cursor: "pointer" }}>Teacher</button>
           <button onClick={() => setRole("student")} style={{ flex: 1, padding: 12, borderRadius: 8, border: role === "student" ? "2px solid #3b82f6" : "2px solid #333", background: role === "student" ? "#3b82f6" : "#333", color: "white", cursor: "pointer" }}>Student</button>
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
       <h2 style={{ margin: 0 }}>Royal Class {classNum} - Room {room} ({role})</h2>
       <button onClick={leave} style={{ background: "#ef4444", color: "white", border: "none", padding: "8px 16px", borderRadius: 8, cursor: "pointer" }}>Leave</button>
     </div>
     {firebaseRooms[room]?.teacher && (
       <div style={{ background: "#222", padding: "10px 14px", borderRadius: 10, marginTop: 12, fontSize: 14 }}>
         <div>Started: {formatTime(firebaseRooms[room]?.teacher?.startedAt)}</div>
         {firebaseRooms[room]?.teacher?.online ? <div>Elapsed: {formatDuration(firebaseRooms[room]?.teacher?.startedAt, now)}</div> : <><div>Ended: {formatTime(firebaseRooms[room]?.teacher?.endedAt)}</div><div>Duration: {formatDuration(firebaseRooms[room]?.teacher?.startedAt, firebaseRooms[room]?.teacher?.endedAt)}</div></>}
       </div>
     )}
     <div style={{ display: "flex", gap: 12, marginTop: 12, alignItems: "flex-start" }}>
       <div style={{ flex: 2 }}>
         {role === "teacher" ? (
           <div style={{ background: "#222", borderRadius: 10, overflow: "hidden", height: 600, position: "relative", boxShadow: FRAME }}>
             <p style={{ position: "absolute", top: 5, left: 8, zIndex: 4, background: "black", padding: "2px 8px", borderRadius: 10, fontSize: 12, margin: 0 }}>You - {name} {myRaised ? "✋" : ""}</p>
             <video ref={myVideoRef} autoPlay playsInline muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
             {frameDiv}
           </div>
         ) : teacherPeer ? (
           <div style={{ background: "#222", borderRadius: 10, overflow: "hidden", height: 600, position: "relative", boxShadow: FRAME }}>
             <p style={{ position: "absolute", top: 5, left: 8, zIndex: 4, background: "black", padding: "2px 8px", borderRadius: 10, fontSize: 12, margin: 0 }}>Teacher</p>
             <PeerVideoFull stream={teacherPeer.stream} />
             {frameDiv}
           </div>
         ) : (
           <div style={{ background: "#222", borderRadius: 10, height: 600, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: FRAME }}>Waiting for Teacher...</div>
         )}
         <video ref={role === "student" ? myVideoRef : undefined} autoPlay playsInline muted style={{ display: "none" }} />
       </div>
       <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
         {role === "student" && (
           <div style={{ background: "#222", borderRadius: 10, overflow: "hidden", height: 180, position: "relative", boxShadow: FRAME }}>
             <p style={{ position: "absolute", top: 5, left: 8, zIndex: 4, background: "black", padding: "2px 8px", borderRadius: 10, fontSize: 12, margin: 0 }}>You - {name} {myRaised ? "✋" : ""}</p>
             <video ref={myVideoRef} autoPlay playsInline muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
             {frameDiv}
           </div>
         )}
         {role === "teacher" && (
           <>
             <p style={{ margin: 0, fontWeight: "bold" }}>Students ({studentPeers.length})</p>
             {visibleStudents.map((p: any) => (
               <div key={p.id} style={{ background: "#222", borderRadius: 10, overflow: "hidden", height: 180, position: "relative", boxShadow: FRAME }}>
                 <p style={{ position: "absolute", top: 5, left: 8, zIndex: 4, background: "black", padding: "2px 8px", borderRadius: 10, fontSize: 12, margin: 0 }}>{raisedHands[cleanName(p.name)] ? "✋ " : ""}{p.name}</p>
                 <PeerVideoSmall stream={p.stream} />
                 {frameDiv}
               </div>
             ))}
             {studentPeers.length > 4 && (
               <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "center" }}>
                 <button onClick={() => setPage(page - 1)} style={{ padding: "6px 12px", borderRadius: 8, border: "none", background: "#333", color: "white", cursor: "pointer" }}>Prev</button>
                 <span>{safePage + 1} / {totalPages}</span>
                 <button onClick={() => setPage(page + 1)} style={{ padding: "6px 12px", borderRadius: 8, border: "none", background: "#333", color: "white", cursor: "pointer" }}>Next</button>
               </div>
             )}
             {studentPeers.length === 0 && <div style={{ background: "#222", borderRadius: 10, height: 180, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: FRAME }}>No students yet</div>}
           </>
         )}
       </div>
     </div>
     <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 16, flexWrap: "wrap" }}>
       <button onClick={toggleMute} style={{ padding: "10px 16px", borderRadius: 999, border: "none", background:"#ef4444", color: "white", cursor: "pointer" }}>{muted ? "Unmute" : "Mute"}</button>
       <button onClick={toggleCam} style={{ padding: "10px 16px", borderRadius: 999, border: "none", background:"#7c3aed", color: "white", cursor: "pointer" }}>{camOff ? "Camera On" : "Camera Off"}</button>
       <button onClick={toggleRaise} style={{ padding: "10px 16px", borderRadius: 999, border: "none", background:"#1e3a8a", color: "white", fontWeight: "bold", cursor: "pointer" }}>{myRaised ? "Lower Hand" : "Raise Hand"}</button>
       {role === "teacher" && <button onClick={toggleMuteAll} style={{ padding: "10px 16px", borderRadius: 999, border: "none", background: "#ef4444", color: "white", cursor: "pointer" }}>{allMuted ? "Unmute All" : "Mute All"}</button>}
     </div>
     <button onClick={toggleProjector} style={{ padding: "10px 16px", borderRadius: 999, border: "none", background: "#2563eb", color: "white", cursor: "pointer", marginTop: 10 }}>Projector Mode</button>
     <button onClick={toggleCast} style={{ padding: "10px 16px", borderRadius: 999, border: "none", background: "#9333ea", color: "white", cursor: "pointer", marginLeft: 10, marginTop: 10 }}>Cast TV</button>
    {role === "teacher" && Object.keys(raisedHands).filter((k: any) => raisedHands[k]).length > 0 && (
       <div style={{ position: "fixed", top: 60, left: "50%", transform: "translateX(-50%)", zIndex: 9999, background: "#facc15", color: "black", padding: "10px 18px", borderRadius: 999, fontWeight: "bold" }}>
         Hands Raised: {Object.keys(raisedHands).filter((k: any) => raisedHands[k]).join(", ")}
       </div>
     )}
   </div>
 );
}
function PeerVideoFull({ stream, label, frameDiv }: any) {
  const ref = useRef<any>(null);
  const boxRef = useRef<any>(null);
  useEffect(() => { if (ref.current && stream) { ref.current.srcObject = stream; ref.current.play().catch(() => {}); } }, [stream]);
  const goFull = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (boxRef.current) await boxRef.current.requestFullscreen();
    } catch(e:any) { alert("Full screen block: " + e.message); }
  };
  return (
    <div ref={boxRef} style={{ position: "relative", width: "100%", height: "100%", background: "#000" }}>
      {label ? <div style={{position:"absolute",top:8,left:8,zIndex:5,background:"rgba(0,0,0,0.7)",color:"#fff",padding:"4px 10px",borderRadius:999,fontSize:13}}>{label}</div> : null}
      <video ref={ref} autoPlay playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      <button onClick={goFull} style={{ position: "absolute", top: 5, right: 5, zIndex: 5, background: "rgba(0,0,0,0.7)", color: "white", border: "none", borderRadius: 999, width: 38, height: 38, cursor: "pointer", fontSize: 16 }}>⛶</button>
      {frameDiv}
    </div>
  );
}

function PeerVideoSmall({ stream, label }: any) {
  const ref = useRef<any>(null);
  const boxRef = useRef<any>(null);
  useEffect(() => { if (ref.current && stream) { ref.current.srcObject = stream; ref.current.play().catch(() => {}); } }, [stream]);
  const goFull = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (boxRef.current) await boxRef.current.requestFullscreen();
    } catch(e:any) { alert("Full screen block: " + e.message); }
  };
  return (
    <div ref={boxRef} style={{ position: "relative", width: "100%", height: "100%", background: "#000" }}>
      {label ? <div style={{position:"absolute",top:6,left:6,zIndex:5,background:"rgba(0,0,0,0.7)",color:"#fff",padding:"3px 8px",borderRadius:999,fontSize:12}}>{label}</div> : null}
      <video ref={ref} autoPlay playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      <button onClick={goFull} style={{ position: "absolute", top: 5, right: 5, zIndex: 5, background: "rgba(0,0,0,0.7)", color: "white", border: "none", borderRadius: 999, width: 34, height: 34, cursor: "pointer", fontSize: 14 }}>⛶</button>
    </div>
  );
} 
