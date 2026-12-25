/**
 * 광장 채팅 동시 접속 부하 테스트.
 *   cd workers/chat && npm run dev            # 다른 터미널에서 Worker 띄우기
 *   node scripts/load.mjs [접속 수] [주소] [Origin]
 * 예: node scripts/load.mjs 200 ws://127.0.0.1:8787 http://localhost:3000
 *
 * 하는 일: N개 연결을 열어 모두 입장 → 접속자 수가 N까지 오르는지 확인 →
 *          여러 사람이 2초 간격 규칙을 지키며 메시지를 보내고, 각 메시지가 N개 연결 모두에 닿는 시간을 잼.
 */
import WebSocket from "ws";

const N = Number(process.argv[2] ?? 200);
const BASE = (process.argv[3] ?? "ws://127.0.0.1:8787").replace(/\/$/, "");
const ORIGIN = process.argv[4] ?? "http://localhost:3000";
const ROOM = `load-${Date.now().toString(36)}`;
const URL = `${BASE}/rooms/${ROOM}/ws`;
const SENDERS = 10;
const ROUNDS = 3; // 한 바퀴 = 보내는 사람 10명이 한 번씩, 바퀴 사이 10초(같은 IP 상한 20개/10초 안)

const pct = (arr, p) => {
  const s = [...arr].sort((a, b) => a - b);
  return s.length ? s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] : NaN;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const conns = [];
const joinTimes = [];
let failed = 0;
const deliveries = new Map(); // text -> { sentAt, got: number[] }
let maxOnline = 0;
let errors = 0;

function open(i) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const ws = new WebSocket(URL, { headers: { Origin: ORIGIN } });
    const c = { ws, i, joined: false };
    const timer = setTimeout(() => {
      failed++;
      resolve(c);
    }, 15000);
    ws.on("open", () => ws.send(JSON.stringify({ type: "join", nick: `load${i}`, country: "KR", clientId: `load-client-${i}-${ROOM}` })));
    ws.on("message", (raw) => {
      const f = JSON.parse(String(raw));
      if (f.type === "welcome") {
        c.joined = true;
        joinTimes.push(performance.now() - t0);
        maxOnline = Math.max(maxOnline, f.online);
        clearTimeout(timer);
        resolve(c);
      } else if (f.type === "presence") maxOnline = Math.max(maxOnline, f.online);
      else if (f.type === "msg") {
        const d = deliveries.get(f.m.text);
        if (d) d.got.push(performance.now() - d.sentAt);
      } else if (f.type === "error") errors++;
    });
    ws.on("error", () => {
      clearTimeout(timer);
      failed++;
      resolve(c);
    });
  });
}

const tStart = performance.now();
// 한꺼번에 몰리지 않게 20개씩 나눠 열기
for (let i = 0; i < N; i += 20) {
  const batch = [];
  for (let j = i; j < Math.min(N, i + 20); j++) batch.push(open(j));
  conns.push(...(await Promise.all(batch)));
}
const openSecs = (performance.now() - tStart) / 1000;
await sleep(1000);
const joined = conns.filter((c) => c.joined).length;

for (let r = 0; r < ROUNDS; r++) {
  for (let s = 0; s < SENDERS; s++) {
    const c = conns[s * Math.floor(N / SENDERS)];
    if (!c?.joined) continue;
    const text = `load round ${r} sender ${s}`;
    deliveries.set(text, { sentAt: performance.now(), got: [] });
    c.ws.send(JSON.stringify({ type: "say", text }));
    await sleep(100);
  }
  await sleep(r < ROUNDS - 1 ? 10_000 : 3000);
}

const all = [...deliveries.values()];
const lat = all.flatMap((d) => d.got);
const full = all.filter((d) => d.got.length === joined).length;
const result = {
  room: ROOM,
  connections: N,
  joined,
  failed,
  maxOnline,
  openAllSeconds: +openSecs.toFixed(2),
  joinMs: { p50: Math.round(pct(joinTimes, 50)), p95: Math.round(pct(joinTimes, 95)), max: Math.round(Math.max(...joinTimes)) },
  messages: all.length,
  deliveredToEveryone: `${full}/${all.length}`,
  deliveries: lat.length,
  deliveryMs: { p50: Math.round(pct(lat, 50)), p95: Math.round(pct(lat, 95)), max: Math.round(Math.max(...lat)) },
  serverErrors: errors,
};
console.log(JSON.stringify(result, null, 2));
for (const c of conns) c.ws.close();
await sleep(500);
process.exit(0);
