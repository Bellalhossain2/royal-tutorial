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
7:[711,721,731,741,751,761,771,781],
8:[811,821,831,841,851,861,871,881],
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
};
const FRAME = "inset 0 0 0 3px #FFC0CB,inset 0 0 0 7px #9966CC,inset 0 0 0 11px #000080";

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
  }, [role, room]);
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
              let dn = conn.peer; const parts = 
                conn.peer.split("-")
              if (parts.length >= 4) dn = parts[3];
addPeer(conn.peer, rs, dn);
});
} catch(e) {}
}, 500);
        conn.on("close", () => removePeer(conn.peer));
});
} catch (e:any) { alert("Camera / Mic blocked: " + e.message); }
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
  if (role === "student" && dataConnRef.current) try { dataConnRef.current.send({ type:"raise-hand", name: cleanName(name || "Student"), raised: next }); } catch(e) {}
  if (role === "teacher") setRaisedHands((prev:any) => ({ ...prev, [cleanName(name || "Teacher")]: next }));
};

const leave = async () => {
  if (role === "teacher") connectionsRef.current.forEach((c:any) => { try { c.send({type:"class-finished"}) } catch(e){} });
  try {
    if (role === "teacher") await teacherOffline(room);
    else if (role === "student") await studentLeave(room, name.replace(/[^a-zA-Z0-9_-]/g,"_"));
  } catch(e) {}
  peerRef.current?.destroy();
  myStreamRef.current?.getTracks().forEach((t:any) => t.stop());
  setJoined(false); setPeers([]); setRole("none"); setMyRaised(false); setRaisedHands({});
};

const toggleMute = () => {
  const next = !muted; setMuted(next);
  myStreamRef.current?.getAudioTracks().forEach((tr:any) => tr.enabled = !next);
  if (role === "student" && dataConnRef.current) try { dataConnRef.current.send({type:"my-mute", name: cleanName(name), muted: next}); } catch(e) {}
  if (role === "teacher") connectionsRef.current.forEach((c:any) => { try { c.send({type:"my-mute", name:"Teacher", muted: next}); } catch(e){} });
};
const [allMuted, setAllMuted] = useState(false);
const toggleMuteAll = () => {
  const next = !allMuted; setAllMuted(next);
  connectionsRef.current.forEach((conn:any) => { try { conn.send({type: next ? "mute-all" : "unmute-all"}); } catch(e){} });
};
const toggleCam = () => {
  const next = !camOff; setCamOff(next);
  myStreamRef.current?.getVideoTracks().forEach((tr:any) => tr.enabled = !next);
};
const toggleProjector = async () => {
  try { await document.documentElement.requestFullscreen(); } catch(e) {}
  try { await (navigator as any).wakeLock.request("screen"); } catch(e) {}
};
const toggleCast = async () => {
  try { await document.documentElement.requestFullscreen(); } catch(e) {}
  try { await (navigator as any).wakeLock.request("screen"); } catch(e) {}
  alert("Cast TV:\nAndroid: Swipe down - Tap Cast - Select TV\n iPhone: Swipe down - Tap Screen Mirroring - Select TV\nVideo will come on TV!");
};
const currentIds = [...(CLASS_IDS[classNum] || [111])];
if (!currentIds.includes(Number(room))) currentIds.push(Number(room));
const frameDiv = <div style={{position:"absolute",inset:0,borderRadius:10,boxShadow:FRAME,pointerEvents:"none",zIndex:3}} />;         
