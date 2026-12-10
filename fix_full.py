import pathlib
p = pathlib.Path("app/page.tsx")
t = p.read_text()

# Add fullscreen helper + wrap PeerVideoFull
old_full = 'return <video ref={ref} autoPlay playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />;'
new_full = '''return (
  <div style={{ position: "relative", width: "100%", height: "100%" }}>
    <video ref={ref} autoPlay playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    <button onClick={(e) => { e.stopPropagation(); const el = (e.target as any).parentElement; if (document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen(); }} style={{ position: "absolute", top: 5, right: 5, zIndex: 5, background: "black", color: "white", border: "none", borderRadius: 6, padding: "4px 8px", cursor: "pointer" }}>⛶</button>
  </div>
);'''

# Replace both occurrences (Full + Small)
t = t.replace(old_full, new_full)

p.write_text(t)
print("OK fullscreen added")
