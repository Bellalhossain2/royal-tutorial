"use client";
import { useEffect, useRef, useState } from "react";
import Peer from "peerjs";

export default function Home() {
  const [name, setName] = useState("");
  const [room, setRoom] = useState("1");
  const [joined, setJoined] = useState(false);
  const [peers, setPeers] = useState<{id: string, name: string, stream: MediaStream}[]>([]);
  const [myId, setMyId] = useState("");
  const myVideoRef = useRef<HTMLVideoElement>(null);
  const myStreamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const peersRef = useRef<{[key: string]: any}>({});

  const join = async () => {
    if (!name) return alert("Enter your name");
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    myStreamRef.current = stream;
    if (myVideoRef.current) {
      myVideoRef.current.srcObject = stream;
      myVideoRef.current.play().catch(()=>{});
    }

    const peerId = `royal-${room}-${name}-${Math.floor(Math.random()*10000)}`;
    const peer = new Peer(peerId);
    peerRef.current = peer;

    peer.on("open", (id) => {
      setMyId(id);
      setJoined(true);
      // Tell everyone in this room I am here - using PeerJS discovery via broadcast
      // We use a simple trick: try to connect to known pattern - instead we use localStorage sync via polling server
      // For now, we will poll a free room list
      announce(id);
    });

    peer.on("call", (call) => {
      // Someone is calling ME - I MUST answer with my video
      call.answer(myStreamRef.current!);
      call.on("stream", (remoteStream) => {
        addPeer(call.peer, remoteStream);
      });
    });

    peer.on("connection", (conn) => {
      conn.on("data", (data: any) => {
        if (data.type === "new-peer") {
          // Someone new joined, I call THEM
          callPeer(data.peerId, data.peerName);
        }
      });
    });

    async function announce(id: string) {
      // Store my id in a shared place - using PeerJS cloud via connecting to a host peer
      // Simple approach: use the room host id
      const hostId = `royal-room-${room}-host`;
      if (id.includes(hostId)) return;
      try {
        const conn = peer.connect(hostId);
        conn.on("open", () => {
          conn.send({ type: "new-peer", peerId: id, peerName: name });
        });
      } catch {}
      // Also become host if no host - create host peer logic below
      setTimeout(() => tryBecomeHost(), 1000);
    }

    function tryBecomeHost() {
      // Host peer listens for new peers and tells everyone
      const hostPeer = new Peer(`royal-room-${room}-host`);
      hostPeer.on("open", () => {
        let known: any[] = [];
        hostPeer.on("connection", (conn) => {
          conn.on("data", (data: any) => {
            if (data.type === "new-peer") {
              // Tell all old peers about new peer, and new peer about old peers
              known.forEach((old) => {
                // tell old to call new
                try {
                  const c1 = hostPeer.connect(old.peerId);
                  c1.on("open", () => c1.send({ type: "new-peer", peerId: data.peerId, peerName: data.peerName }));
                } catch {}
                // tell new to call old
                try {
                  const c2 = hostPeer.connect(data.peerId);
                  c2.on("open", () => c2.send({ type: "new-peer", peerId: old.peerId, peerName: old.peerName }));
                } catch {}
              });
              known.push(data);
            }
          });
        });
      });
      hostPeer.on("error", () => {
        // Host already exists, that's good - do nothing
        hostPeer.destroy();
      });
    }

    function callPeer(peerId: string, peerName: string) {
      if (peersRef.current[peerId]) return;
      const call = peer.call(peerId, myStreamRef.current!);
      peersRef.current[peerId] = call;
      call.on("stream", (remoteStream) => {
        addPeer(peerId, remoteStream, peerName);
      });
    }

    function addPeer(id: string, stream: MediaStream, peerName = "Student") {
      setPeers((prev) => {
        if (prev.find((p) => p.id === id)) return prev;
        return [...prev, { id, name: peerName, stream }];
      });
    }
  };

  const leave = () => {
    peerRef.current?.destroy();
    myStreamRef.current?.getTracks().forEach((t) => t.stop());
    setJoined(false);
    setPeers([]);
  };

  return (
    <div style={{ background: "black", color: "white", minHeight: "100vh", padding: 20, textAlign: "center" }}>
      <h1 style={{ color: "gold", fontSize: 32 }}>👑 ROYAL TUTORIAL</h1>
      <p>Live Classes • 15 Rooms • Teacher + Students</p>
      {!joined ? (
        <div style={{ background: "#222", padding: 20, borderRadius: 12, maxWidth: 400, margin: "20px auto" }}>
          <input placeholder="Your Name - e.g. Bellal" value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%", padding: 12, marginBottom: 10, borderRadius: 8, color: "black" }} />
          <select value={room} onChange={(e) => setRoom(e.target.value)} style={{ width: "100%", padding: 12, marginBottom: 10, borderRadius: 8, color: "black" }}>
            {Array.from({ length: 15 }, (_, i) => <option key={i} value={String(i + 1)}>Room {i + 1}</option>)}
          </select>
          <button onClick={join} style={{ width: "100%", padding: 12, background: "gold", color: "black", fontWeight: "bold", borderRadius: 8 }}>Join Class</button>
        </div>
      ) : (
        <div>
          <p>✅ Joined Room {room} as {name} <button onClick={leave} style={{ background: "red", color: "white", padding: "6px 12px", borderRadius: 8, marginLeft: 10 }}>Leave</button></p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center" }}>
            <div><p>📹 You - {name}</p><video ref={myVideoRef} autoPlay muted playsInline style={{ width: 300, height: 200, background: "#333", borderRadius: 10 }} /></div>
            {peers.map((p) => (
              <PeerVideo key={p.id} name={p.name} stream={p.stream} />
            ))}
          </div>
          {peers.length === 0 && <p style={{ marginTop: 20, color: "#aaa" }}>Waiting for others to join Room {room}...</p>}
        </div>
      )}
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
