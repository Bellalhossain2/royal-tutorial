import pathlib
p = pathlib.Path("app/page.tsx")
t = p.read_text()
# Add back the missing { before studentPeers.map (only first occurrence)
if "{studentPeers.map" not in t:
    t = t.replace("studentPeers.map", "{studentPeers.map", 1)
    print("added {")
else:
    print("already has {")
p.write_text(t)
print("OK fix5")
