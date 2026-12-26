/**
 * 마을 아바타 동시 접속 부하 테스트.
 *   cd workers/chat && npm run dev            # 다른 터미널에서 Worker 띄우기
 *   node scripts/presence-load.mjs [사람 수] [초] [주소] [Origin]
 * 예: node scripts/presence-load.mjs 200 20 ws://127.0.0.1:8787 http://localhost:3000
 *
 * 하는 일: N명이 입장해 실제 클라이언트와 같은 간격(사람 수에 따라 0.125~0.4초)으로 위치를 보내며 걷고,
 *   - 측정용 10명이 보낸 위치가 근처 사람에게 닿는 시간(서버가 0.1초씩 모으는 시간 포함)
 *   - 서버는 움직인 사람이 40명을 넘으면 받는 사람마다 가까운 40명만 보내므로, 정확도는 '가까운 30명'으로 잼
 *   - 한 사람이 받는 위치 묶음 수·크기
 *   - 나중에 들어온 사람이 받는 스냅샷에 모두가 있는지
 *   - 끝난 뒤 모두가 본 마지막 위치가 실제 위치와 맞는지
 * 를 잽니다.
 */
import WebSocket from "ws";

const N = Number(process.argv[2] ?? 200);
const SECS = Number(process.argv[3] ?? 20);
const BASE = (process.argv[4] ?? "ws://127.0.0.1:8787").replace(/\/$/, "");
const ORIGIN = process.argv[5] ?? "http://localhost:3000";
const ROOM = `pload-${Date.now().toString(36)}`;
const URL = `${BASE}/rooms/${ROOM}/ws`;
const PROBES = 10;
/** 받은 내용을 자세히 보는 사람(측정용 10명 + 그 근처 30명). 나머지는 묶음 수와 크기만 셈(부하 발생기가 먼저 지치지 않게) */
const MONITORS = 40;
/** 실제 클라이언트와 같은 간격(src/lib/chat/protocol.ts의 posIntervalMs와 같게 유지). 인자 5번째로 바꿀 수 있음 */
const posIntervalMs = (online) => (online <= 50 ? 125 : online <= 100 ? 200 : online <= 160 ? 300 : online <= 220 ? 400 : online <= 300 ? 600 : 800);
const SEND_MS = Number(process.argv[6] ?? posIntervalMs(N));
/** 처음 2초(모두가 한꺼번에 나타나는 때)는 지연 통계에서 뺌 */
const WARMUP_MS = 2000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pct = (arr, p) => {
  const s = [...arr].sort((a, b) => a - b);
  return s.length ? s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] : NaN;
};

const clients = [];
const latency = [];
let errors = 0;
let sent = 0;

function open(i) {
  return new Promise((resolve) => {
    const ws = new WebSocket(URL, { headers: { Origin: ORIGIN } });
    const c = { i, ws, sid: "", joined: false, frames: 0, entries: 0, bytes: 0, seen: new Map(), last: null, probe: i < PROBES, monitor: i < MONITORS, seq: 0, sentAt: new Map() };
    const timer = setTimeout(() => resolve(c), 15000);
    ws.on("open", () => ws.send(JSON.stringify({ type: "join", nick: `walker${i}`, country: "KR", clientId: `presence-load-${i}-abcdef` })));
    ws.on("message", (d) => {
      const raw = String(d);
      if (c.joined && !c.monitor) {
        if (raw.startsWith('{"type":"moves"')) {
          c.frames++;
          c.bytes += raw.length;
        }
        return;
      }
      const f = JSON.parse(raw);
      if (f.type === "welcome") {
        c.sid = f.you.sid;
        c.joined = true;
        clearTimeout(timer);
        resolve(c);
      } else if (f.type === "moves") {
        c.frames++;
        c.bytes += raw.length;
        c.entries += f.l.length;
        const now = performance.now();
        for (const [sid, x, z] of f.l) {
          c.seen.set(sid, [x, z]);
          const p = probeBySid.get(sid);
          if (p && p !== c) {
            const seq = Math.round((z + 20) / 0.05);
            const t = p.sentAt.get(seq);
            if (t !== undefined && t - start > WARMUP_MS) latency.push(now - t);
          }
        }
      } else if (f.type === "pjoin") c.seen.set(f.p.sid, [f.p.x, f.p.z]);
      else if (f.type === "pleave") c.seen.delete(f.sid);
      else if (f.type === "error") errors++;
    });
    ws.on("error", () => errors++);
  });
}

const probeBySid = new Map();
let start = 0;
const t0 = performance.now();
for (let i = 0; i < N; i += 25) {
  const batch = await Promise.all(Array.from({ length: Math.min(25, N - i) }, (_, k) => open(i + k)));
  clients.push(...batch);
}
const joined = clients.filter((c) => c.joined).length;
const joinMs = performance.now() - t0;
for (const c of clients) if (c.probe) probeBySid.set(c.sid, c);

// 걷기: 일반 사람은 원을 따라(초속 1.5m), 측정용은 z를 0.05m씩 올리며 그 칸 번호로 보낸 시각을 기록
// 실제 사람처럼 보내는 때를 흩어 놓음(모두가 같은 순간에 보내지 않게)
start = performance.now();
const TICK = 25;
const slots = Math.max(1, Math.round(SEND_MS / TICK));
let tickN = 0;
const tick = setInterval(() => {
  const t = (performance.now() - start) / 1000;
  const slot = tickN++ % slots;
  for (const c of clients) {
    if (!c.joined || c.ws.readyState !== 1 || c.i % slots !== slot) continue;
    let x, z;
    if (c.probe) {
      c.seq++;
      x = -40 + c.i * 2;
      z = -20 + c.seq * 0.05;
      c.sentAt.set(c.seq, performance.now());
    } else if (c.monitor) {
      const a = (c.i * 0.9 + t * 0.2) % (Math.PI * 2);
      x = -30 + Math.cos(a) * (3 + (c.i % 6));
      z = -12 + Math.sin(a) * (3 + (c.i % 6));
    } else {
      const a = (c.i * 0.7 + t * 0.1) % (Math.PI * 2);
      const r = 8 + (c.i % 25);
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
    }
    x = Math.round(x * 100) / 100;
    z = Math.round(z * 100) / 100;
    c.last = [x, z];
    c.ws.send(JSON.stringify({ type: "pos", x, z, yaw: 0, m: 1 }));
    sent++;
  }
}, TICK);
await sleep(SECS * 1000);
clearInterval(tick);
await sleep(600);

// 나중에 들어온 사람의 스냅샷
const late = await new Promise((resolve) => {
  const ws = new WebSocket(URL, { headers: { Origin: ORIGIN } });
  ws.on("open", () => ws.send(JSON.stringify({ type: "watch" })));
  ws.on("message", (d) => {
    const f = JSON.parse(String(d));
    if (f.type === "hello") {
      resolve(f.people.length);
      ws.close();
    }
  });
  setTimeout(() => resolve(-1), 10000);
});

// 정확도: 측정하는 사람마다 실제로 가장 가까운 30명의 마지막 위치를 정확히 알고 있는가
let pairs = 0;
let exact = 0;
for (const c of clients.filter((x) => x.monitor && x.last)) {
  const near = clients
    .filter((o) => o !== c && o.last)
    .map((o) => ({ o, d: (o.last[0] - c.last[0]) ** 2 + (o.last[1] - c.last[1]) ** 2 }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 30);
  for (const { o } of near) {
    pairs++;
    const s = c.seen.get(o.sid);
    if (s && s[0] === o.last[0] && s[1] === o.last[1]) exact++;
  }
}
const frames = clients.map((c) => c.frames / SECS);
const result = {
  people: N,
  joined,
  joinMs: Math.round(joinMs),
  secs: SECS,
  sendIntervalMs: SEND_MS,
  positionsSent: sent,
  sentPerSec: Math.round(sent / SECS),
  latencyMs: { samples: latency.length, p50: Math.round(pct(latency, 50)), p95: Math.round(pct(latency, 95)), p99: Math.round(pct(latency, 99)), max: Math.round(Math.max(...latency)) },
  movesFramesPerClientPerSec: +(frames.reduce((a, b) => a + b, 0) / frames.length).toFixed(1),
  avgEntriesPerFrameMonitors: Math.round(clients.reduce((a, c) => a + c.entries, 0) / Math.max(1, clients.filter((c) => c.monitor).reduce((a, c) => a + c.frames, 0))),
  kbPerClientPerSec: +(clients.reduce((a, c) => a + c.bytes, 0) / clients.length / SECS / 1024).toFixed(1),
  lateSnapshot: late,
  nearest30Match: `${exact}/${pairs}`,
  errors,
};
console.log(JSON.stringify(result, null, 2));
for (const c of clients) c.ws.close();
await sleep(300);
process.exit(0);
