"use client";
import { useEffect, useRef, useState } from "react";
import Peer from "peerjs";
import { teacherOnline, teacherOffline, studentJoin, studentLeave, listenRooms } from "../lib/firebase";

const CLASS_IDS: any = {
1:[111,121,131,141,151,112,122,132,142,152,113,123,133,143,153,114,124,134,144,154,115,125,135,145,155,116,126,136,146,156,117,127,137,147,157,118,128,138,148,158,119,129,139,149,159,1110,1210,1310,1410,1510,1111,1211,1311,1411,1511,1112,1212,1312,1412,1512,1113,1213,1313,1413,1513,1114,1214,1314,1414,1514,1115,1215,1315,1415,1515,1116,1216,1316,1416,1516,1117,1217,1317,1417,1517,1118,1218,1318,1418,1518,1119,1219,1319,1419,1519,1120,1220,1320,1420,1520,1121,1221,1321,1421,1521,1122,1222,1322,1422,1522,1123,1223,1323,1423,1523,1124,1224,1324,1424,1524,1125,1225,1325,1425,1525,1126,1226,1326,1426,1526,1127,1227,1327,1427,1527,1128,1228,1328,1428,1528,1129,1229,1329,1429,1529,1130,1230,1330,1430,1530,1131,1231,1331,1431,1531,1132,1232,1332,1432,1532,1133,1233,1333,1433,1533,1134,1234,1334,1434,1534,1135,1235,1335,1435,1535,1136,1236,1336,1436,1536,1137,1237,1337,1437,1537,1138,1238,1338,1438,1538,1139,1239,1339,1439,1539,1140,1240,1340,1440,1540,1141,1241,1341,1441,1541,1142,1242,1342,1442,1542,1143,1243,1343,1443,1543,1144,1244,1344,1444,1544,1145,1245,1345,1445,1545,1146,1246,1346,1446,1546,1147,1247,1347,1447,1547,1148,1248,1348,1448,1548,1149,1249,1349,1449,1549,1150,1250,1350,1450,1550,1151,1251,1351,1451,1551,1152,1252,1352,1452,1552,1153,1253,1353,1453,1553,1154,1254,1354,1454,1554,1155,1255,1355,1455,1555,1156,1256,1356,1456,1556,1157,1257,1357,1457,1557,1158,1258,1358,1458,1558,1159,1259,1359,1459,1559,1160,1260,1360,1460,1560,1161,1261,1361,1461,1561,1162,1262,1362,1462,1562,1163,1263,1363,1463,1563,1164,1264,1364,1464,1564,1165,1265,1365,1465,1565,1166,1266,1366,1466,1566,1167,1267,1367,1467,1567,1168,1268,1368,1468,1568,1169,1269,1369,1469,1569,1170,1270,1370,1470,1570,1171,1271,1371,1471,1571,1172,1272,1372,1472,1572,1173,1273,1373,1473,1573,1174,1274,1374,1474,1574,1175,1275,1375,1475,1575,1176,1276,1376,1476,1576,1177,1277,1377,1477,1577,1178,1278,1378,1478,1578,1179,1279,1379,1479,1579,1180,1280,1380,1480,1580,1181,1281,1381,1481,1581,1182,1282,1382,1482,1582,1183,1283,1383,1483,1583,1184,1284,1384,1484,1584,1185,1285,1385,1485,1585,1186,1286,1386,1486,1586,1187,1287,1387,1487,1587,1188,1288,1388,1488,1588,1189,1289,1389,1489,1589,1190,1290,1390,1490,1590,1191,1291,1391,1491,1591,1192,1292,1392,1492,1592,1193,1293,1393,1493,1593,1194,1294,1394,1494,1594,1195,1295,1395,1495,1595,1196,1296,1396,1496,1596,1197,1297,1397,1497,1597,1198,1298,1398,1498,1598,1199,1299,1399,1499,1599,11100,12100,13100,14100,15100,11101,12101,13101,14101,15101,11102,12102,13102,14102,15102,11103,12103,13103,14103,15103,11104,12104,13104,14104,15104,11105,12105,13105,14105,15105,11106,12106,13106,14106,15106,11107,12107,13107,14107,15107,11108,12108,13108,14108,15108,11109,12109,13109,14109,15109,11110,12110,13110,14110,15110,11111,12111,13111,14111,15111,11112,12112,13112,14112,15112,11113,12113,13113,14113,15113,11114,12114,13114,14114,15114,11115,12115,13115,14115,15115,11116,12116,13116,14116,15116,11117,12117,13117,14117,15117,11118,12118,13118,14118,15118,11119,12119,13119,14119,15119,11120,12120,131120,14120,15120,11121,12121,13121,14121,15121,11122,12122,13122,14122,15122,11123,12123,13123,14123,15123,11124,12124,13124,14124,15124,11125,12125,13125,14125,15125,11126,12126,13126,14126,15126,11127,12127,13127,14127,15127,11128,12128,13128,14128,15128,11129,12129,13129,14129,15129,11130,12130,13130,14130,15130,11131,12131,13131,14131,15131,11132,12132,13132,14132,15132,11133,12133,13133,14133,15133,11134,12134,13134,14134,15134,11135,12135,13135,14135,15135,11136,12136,13136,14136,15136,11137,12137,13137,14137,15137,11138,12138,13138,14138,15138,11139,12139,13139,14139,15139,11140,12140,13140,14140,15140,11141,12141,13141,14141,15141,11142,12142,13142,14142,15142,11143,12143,13143,14143,15143,11144,12144,13144,14144,15144,11145,12145,13145,14145,15145,11146,12146,13146,14146,15146,11147,12147,13147,14147,15147,11148,12148,13148,14148,15148,11149,12149,13149,14149,15149,11150,12150,13150,14150,15150,11151,12151,13151,14151,15151,11152,12152,13152,14152,15152,11153,12153,13153,14153,15153,11154,12154,13154,14154,15154,11155,12155,13155,14155,15155,11156,12156,13156,14156,15156,11157,12157,13157,14157,15157,11158,12158,13158,14158,15158,11159,12159,13159,14159,15159,11160,12160,13160,14160,1560,
2:[211,221,231,241,251,212,222,232,242,252,213,223,233,243,253,214,224,234,244,254,215,225,235,245,255,216,226,236,246,256,217,227,237,247,257,218,228,238,248,258,219,229,239,249,259,2110,2210,2310,2410,2510,2111,2211,2311,2411,2511,2112,2212,2312,2412,2512,2113,2213,2313,2413,2513,2114,2214,2314,2414,2514,2115,2215,2315,2415,2515,2116,2216,2316,2416,2516,2117,2217,2317,2417,2517,2118,2218,2318,2418,2518,2119,2219,2319,2419,2519,2120,2220,2320,2420,2520,2121,2221,2321,2421,2521,2122,2222,2322,2422,2522,2123,2223,2323,2423,2523,2124,2224,2324,2424,2524,2125,2225,2325,2425,2525,2126,2226,2326,2426,2526,2127,2227,2327,2427,2527,2128,2228,2328,2428,2528,2129,2229,2329,2429,2529,2130,2230,2330,2430,2530,2131,2231,2331,2431,2531,2132,2232,2332,2432,2532,2133,2233,2333,2433,2533,2134,2234,2334,2434,2534,2135,2235,2335,2435,2535,2136,2236,2336,2436,2536,2137,2237,2337,2437,2537,2138,2238,2338,2438,2538,2139,2239,2339,2439,2539,2140,2240,2340,2440,2540,2141,2241,2341,2441,2541,2142,2242,2342,2442,2542,2143,2243,2343,2443,2543,2144,2244,2344,2444,2544,2145,2245,2345,2445,2545,2146,2246,2346,2446,2546,2147,2247,2347,2447,2547,2148,2248,2348,2448,2548,2149,2249,2349,2449,2549,2150,2250,2350,2450,2550,2151,2251,2351,2451,2551,2152,2252,2352,2452,2552,2153,2253,2353,2453,2553,2154,2254,2354,2454,2554,2155,2255,2355,2455,2555,2156,2256,2356,2456,2556,2157,2257,2357,2457,2557,2158,2258,2358,2458,2558,2159,2259,2359,2459,2559,2160,2260,2360,2460,2560,2161,2261,2361,2461,2561,2162,2262,2362,2462,2562,2163,2263,2363,2463,2563,2164,2264,2364,2464,2564,2165,2265,2365,2465,2565,2166,2266,2366,2466,2566,2167,2267,2367,2467,2567,2168,2268,2368,2468,2568,2169,2269,2369,2469,2569,2170,2270,2370,2470,2570,2171,2271,2371,2471,2571,2172,2272,2372,2472,2572,2173,2273,2373,2473,2573,2174,2274,2374,2474,2574,2175,2275,2375,2475,2575,2176,2276,2376,2476,2576,2177,2277,2377,2477,2577,2178],2278,2378,2478,2578,2179,2279,2379,2479,2579,2180,2280,2380,2480,2580,2181,2281,2381,2481,2581,2182,2282,2382,2482,2582,2183,2283,2383,2483,2583,2184,2284,2384,2484,2584,2185,2285,2385,2485,2585,2186,2286,2386,2486,2586,2187,2287,2387,2487,2587,2188,2288,2388,2488,2588,2189,2289,2389,2489,2589,2190,2290,2390,2490,2590,2191,2291,2391,2491,2591,2192,2292,2392,2492,2592,2193,2293,2393,2493,2593,2194,2294,2394,2494,2594,2195,2295,2395,2495,2595,2196,2296,2396,2496,2596,2197,2297,2397,2497,2597,2198,2298,2398,2498,2598,2199,2299,2399,2499,2599,21100,22100,23100,24100,25100,21101,22101,23101,24101,25101,21102,22102,23102,24102,25102,21103,22103,23103,24103,25103,21104,22104,23104,24104,25104,21105,22105,23105,24105,25105,21106,22106,23106,24106,25106,21107,22107,23107,24107,25107,21108,22108,23108,24108,25108,21109,22109,23109,24109,25109,21110,22110,23110,24110,25110,21111,22111,23111,24111,25111,21112,22112,23112,24112,25112,21113,22113,23113,24113,25113,21114,22114,23114,24114,25114,21115,22115,23115,24115,25115,21116,22116,23116,24116,25116,21117,22117,23117,24117,25117,21118,22118,23118,24118,25118,21119,22119,23119,24119,25119,21120,22120,231120,24120,25120,21121,22121,23121,24121,25121,21122,22122,23122,24122,25122,21123,22123,23123,24123,25123,21124,22124,23124,24124,25124,21125,22125,23125,24125,25125,21126,22126,23126,24126,25126,21127,22127,23127,24127,25127,21128,22128,23128,24128,25128,21129,22129,23129,24129,25129,21130,22130,23130,24130,25130,21131,22131,23131,24131,25131,21132,22132,23132,24132,25132,21133,22133,23133,24133,25133,21134,22134,23134,24134,25134,21135,22135,23135,24135,25135,21136,22136,23136,24136,25136,21137,22137,23137,24137,25137,21138,22138,23138,24138,25138,21139,22139,23139,24139,25139,21140,22140,23140,24140,25140,21141,22141,23141,24141,25141,21142,22142,23142,24142,25142,21143,22143,23143,24143,25143,21144,22144,23144,24144,25144,21145,22145,23145,24145,25145,21146,22146,23146,24146,25146,21147,22147,23147,24147,25147,21148,22148,23148,24148,25148,21149,22149,23149,24149,25149,21150,22150,13150,14150,15150,11151,12151,13151,14151,15151,11152,12152,13152,14152,15153:[311,321,331,341,351,361],
4:[411,421,431,441,451,461],
5:[511,521,531,541,551,561],
6:[611,621,631,641,651,661,671],
7:[711,721,731,741,751,761,771],
8:[811,821,831,841,851,861,871],
9:[911,921,931,941,951,961,971,981],
10:[1011,1021,1031,1041,1051,1061,1071,1081],
11:[1111,1121,1131,1141,1151,1161,1171,1181],
12:[1211,1221,1231,1241,1251,1261,1271,1281],
13:[1311,1321,1331,1341,1351,1361,1371,1381],
14:[1411,1421,1431,1441,1451,1461,1471,1481]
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
  useEffect(() => {
    const p = JSON.parse(localStorage.getItem('royal_profile') || 'null')
    if (p) {
      setName(p.name); setRoom(p.room); setRole(p.role);
      const c = String(Math.floor(Number(p.room) / 100) || 1);
      setClassNum(CLASS_IDS[c] ? c : "1");
    }
  }, [])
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
              const nextId = String(Number(room) + 10 );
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

function PeerVideoFull({ stream }: any) {
  const ref = useRef<any>(null);
  useEffect(() => { if (ref.current && stream) { ref.current.srcObject = stream; ref.current.play().catch(() => {}); } }, [stream]);
  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <video ref={ref} autoPlay playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      <button onClick={(e) => { e.stopPropagation(); const el = (e.target as any).parentElement; if (document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen(); }} style={{ position: "absolute", top: 5, right: 5, zIndex: 5, background: "black", color: "white", border: "none", borderRadius: 8, padding: "6px 10px", cursor: "pointer" }}>Full</button>
    </div>
  );
}
function PeerVideoSmall({ stream }: any) {
  const ref = useRef<any>(null);
  useEffect(() => { if (ref.current && stream) { ref.current.srcObject = stream; ref.current.play().catch(() => {}); } }, [stream]);
  return <video ref={ref} autoPlay playsInline style={{ width: "100%", height: "100%", objectFit: "cover" }} />;
} 
