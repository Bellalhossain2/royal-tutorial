import pathlib, re
p = pathlib.Path("app/page.tsx")
t = p.read_text()

# 1. Fix broken select on line 117 - remove the hands code from inside <select>
t = re.sub(r'<select value=\{room\}.*?onChange', '<select value={room} onChange', t, count=1, flags=re.DOTALL)

# 2. Remove old misplaced Raise button (we will re-add it floating)
t = re.sub(r'\n\s*<button onClick=\{toggleRaise\}.*?</button>', '', t, count=1, flags=re.DOTALL)

# 3. Add floating Raise button + Hands banner right AFTER the classroom Leave button
# Find Leave button that is in classroom (the one with red / after Mic buttons)
# Fallback: insert before the teacher video div
anchor = 'studentPeers.map'
if anchor in t:
    floating = '''
      {joined && (
        <>
          <div style={{ position: "fixed", bottom: 20, right: 20, zIndex: 9999, display: "flex", gap: 10, alignItems: "center" }}>
            <button onClick={toggleRaise} style={{ padding: "12px 18px", borderRadius: 999, background: myRaised ? "#facc15" : "white", color: "black", border: "2px solid #000", fontWeight: "bold", fontSize: 16, cursor: "pointer", boxShadow: "0 4px 12px rgba(0,0,0,0.3)" }}>{myRaised ? "✋ Lower Hand" : "✋ Raise Hand"}</button>
          </div>
          {Object.keys(raisedHands).filter((k:any)=>raisedHands[k]).length > 0 && (
            <div style={{ position: "fixed", top: 10, left: "50%", transform: "translateX(-50%)", zIndex: 9999, background: "#facc15", color: "black", padding: "10px 18px", borderRadius: 999, fontWeight: "bold", boxShadow: "0 4px 12px rgba(0,0,0,0.3)" }}>
              ✋ Hands Raised: {Object.keys(raisedHands).filter((k:any)=>raisedHands[k]).join(", ")}
            </div>
          )}
        </>
      )}
'''
    t = t.replace(anchor, floating + anchor, 1)

p.write_text(t)
print("OK raise fixed")
