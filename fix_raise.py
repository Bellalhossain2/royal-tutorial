import pathlib, re
p = pathlib.Path("app/page.tsx")
t = p.read_text()

# 1. Add state after studentPeers line
if "raisedHands" not in t:
    t = re.sub(r"(const \[studentPeers.*\n)", r"\1  const [raisedHands, setRaisedHands] = useState<Record<string, boolean>>({});\n  const [myRaised, setMyRaised] = useState(false);\n  const dataConnRef = useRef<any>(null);\n", t, count=1)

# 2. Teacher: listen for data connections - insert before peer.on("call"
if "raise-hand" not in t:
    t = t.replace('peer.on("call"', '''peer.on("connection", (conn: any) => {
      conn.on("data", (d: any) => {
        if (d && d.type === "raise-hand") {
          setRaisedHands((prev:any) => ({...prev, [d.name]: d.raised}));
        }
      });
    });
    peer.on("call"''', 1)

# 3. Student: connect data channel to teacher - insert after const call = peer.call
    t = t.replace('const call = peer.call(', '''const dc:any = peer.connect("royal-room-" + room + "-teacher");
      dc.on("open", ()=>{ dataConnRef.current = dc; });
      const call = peer.call(''', 1)

# 4. Toggle function - insert before const leave
    t = t.replace('const leave =', '''const toggleRaise = () => {
      const next = !myRaised;
      setMyRaised(next);
      if (role === "student" && dataConnRef.current) {
        try { dataConnRef.current.send({type:"raise-hand", name: name || "Student", raised: next}); } catch(e){}
      }
      if (role === "teacher") {
        setRaisedHands((prev:any)=>({...prev, [name||"Teacher"]: next}));
      }
    };
    const leave =''', 1)

# 5. Button in controls - after Leave button
    t = t.replace('>Leave</button>', '''>Leave</button>
        <button onClick={toggleRaise} style={{ padding: "8px 14px", borderRadius: 8, background: myRaised ? "#facc15" : "white", color: "black", border: "1px solid #ccc", fontWeight: "bold" }}>{myRaised ? "✋ Lower Hand" : "✋ Raise Hand"}</button>''', 1)

# 6. Banner for teacher - after Room {room} text
    t = t.replace('{room}', '''{room} {Object.values(raisedHands).filter(Boolean).length > 0 ? " | ✋ Hands: " + Object.keys(raisedHands).filter((k:any)=>raisedHands[k]).join(", ") : ""}''', 1)

p.write_text(t)
print("OK raise hand added")
