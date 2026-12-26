import { DurableObject } from "cloudflare:workers";
import type { Env } from "./env";
import { isCountry } from "../../../src/lib/seoul/countries";
import {
  MAX_FRAME_CHARS, MAX_SPEED, MOVE_FLUSH_MS, MOVE_SLACK, PING, PONG, POS_PER_SEC, WORLD_BOUND,
  type ChatMessage, type ClientFrame, type ErrorCode, type Move, type Person, type ServerFrame,
} from "../../../src/lib/chat/protocol";
import { HISTORY_MAX, checkMessage, checkNick, checkPos, emptyRate, normalizeText, rateCheck, type PosRate, type PosState, type RateState } from "../../../src/lib/chat/rules";

/** 소켓마다 붙여 두는 정보. 객체가 잠들었다 깨도 serializeAttachment로 남아 있음 */
type Attachment = {
  joined: boolean;
  /** 입장 없이 마을의 다른 사람만 보는 연결 */
  watch: boolean;
  /** 연결(아바타) ID */
  sid: string;
  uid: string;
  nick: string;
  country: string;
  ip: string;
  rate: RateState;
  /** 마지막으로 받아들인 위치(없으면 마을에 안 보임) */
  p?: PosState;
  pr: PosRate;
  /** 연달아 순간이동으로 버린 횟수(정상 위치가 오면 0) */
  tp?: number;
  /** 마지막으로 소켓에 저장한 시각(위치는 PERSIST_MS마다만 저장) */
  sv?: number;
  /** 입장하지 않은 사람이 보는 곳(가까운 사람 위치만 받기 위해) */
  vx?: number;
  vz?: number;
};

/** 같은 IP에서 여러 이름으로 몰아 보내는 것을 막는 느슨한 상한(통신사 공유 IP를 생각해 넉넉히) */
const IP_WINDOW_MS = 10_000;
const IP_MAX = 20;

const enc = new TextEncoder();

async function hashId(clientId: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(`noonkkot:${clientId}`));
  return [...new Uint8Array(buf)].slice(0, 6).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** 순간이동으로 연달아 이만큼 버리면 새 자리로 다시 나타나게 함(위치는 초당 8번쯤 오므로 1초 남짓) */
const TELEPORT_RESYNC = 8;
/** 위치를 소켓에 저장하는 간격(객체가 잠들었다 깨면 이만큼 지난 위치로 복구) */
const PERSIST_MS = 2000;
/** 한 사람에게 보내는 위치 묶음의 최대 인원(가까운 순). 화면에는 가까운 30명만 그림 */
const NEAR_K = 40;
/** 가까운 사람을 고를 때 쓰는 칸 크기(m). 칸 가운데 기준으로 NEAR_K명이라 화면의 30명보다 넉넉히 */
const CELL = 6;

function sid(): string {
  return [...crypto.getRandomValues(new Uint8Array(5))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function newId(now: number): string {
  const r = crypto.getRandomValues(new Uint8Array(4));
  return now.toString(36) + [...r].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * 채팅방 하나 = Durable Object 하나. WebSocket Hibernation API를 써서
 * 아무도 말하지 않을 때는 객체가 잠들 수 있습니다(상시 타이머 없음).
 * 핑·퐁은 setWebSocketAutoResponse로 런타임이 대신 답해 객체를 깨우지 않습니다.
 */
export class ChatRoom extends DurableObject<Env> {
  private recent: ChatMessage[] = [];
  /** 같은 사람이 탭을 여러 개 열어도 한 사람으로 세는 보내기 기록. 잠들면 비지만 잠드는 건 조용할 때뿐 */
  private rates = new Map<string, RateState>();
  private ipHits = new Map<string, number[]>();
  /** 모아서 보낼 위치(연결 ID별 마지막 값). MOVE_FLUSH_MS마다 한 번에 방송, 움직임이 없으면 타이머도 없음 */
  private pending = new Map<string, Move>();
  /** 소켓 정보 메모리 사본. 위치처럼 자주 바뀌는 값은 여기만 고치고 소켓 저장은 가끔 */
  private cache = new Map<WebSocket, Attachment>();
  private flushTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
    ctx.blockConcurrencyWhile(async () => {
      this.recent = (await ctx.storage.get<ChatMessage[]>("recent")) ?? [];
    });
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("Expected WebSocket", { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    const att: Attachment = { joined: false, watch: false, sid: sid(), uid: "", nick: "", country: "XX", ip: request.headers.get("x-chat-ip") ?? "", rate: emptyRate(), pr: { win: 0, n: 0 } };
    this.save(server, att);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer): Promise<void> {
    if (typeof data !== "string" || data.length > MAX_FRAME_CHARS) return this.send(ws, { type: "error", code: "bad_frame" });
    let frame: ClientFrame;
    try {
      frame = JSON.parse(data) as ClientFrame;
    } catch {
      return this.send(ws, { type: "error", code: "bad_frame" });
    }
    if (!frame || typeof frame !== "object") return this.send(ws, { type: "error", code: "bad_frame" });
    if (frame.type === "join") return this.onJoin(ws, frame);
    if (frame.type === "say") return this.onSay(ws, frame.text);
    if (frame.type === "ping") return this.send(ws, { type: "pong" });
    if (frame.type === "pos") return this.onPos(ws, frame);
    if (frame.type === "watch") return this.onWatch(ws);
    if (frame.type === "leave") return this.onLeave(ws);
    if (frame.type === "view") return this.onView(ws, frame);
    return this.send(ws, { type: "error", code: "bad_frame" });
  }

  async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code, "bye");
    } catch {
      /* 이미 닫힘 */
    }
    this.dropAvatar(ws);
    this.cache.delete(ws);
    this.broadcastPresence(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    this.dropAvatar(ws);
    this.cache.delete(ws);
    this.broadcastPresence(ws);
  }

  /** 끊긴 연결의 아바타를 바로 없애고 다른 사람에게 알림 */
  private att(ws: WebSocket): Attachment {
    let a = this.cache.get(ws);
    if (!a) {
      a = ws.deserializeAttachment() as Attachment;
      if (a) this.cache.set(ws, a);
    }
    return a;
  }

  private save(ws: WebSocket, a: Attachment, persist = true): void {
    if (persist) {
      a = { ...a, sv: Date.now() };
      ws.serializeAttachment(a);
    }
    this.cache.set(ws, a);
  }

  private dropAvatar(ws: WebSocket): void {
    const a = this.att(ws);
    if (!a?.sid) return;
    this.pending.delete(a.sid);
    if (a.p && !a.p.in) this.broadcast({ type: "pleave", sid: a.sid }, ws);
  }

  /** 관리자: 메시지 하나 지우기 */
  async deleteMessage(id: string): Promise<boolean> {
    const before = this.recent.length;
    this.recent = this.recent.filter((m) => m.id !== id);
    if (this.recent.length === before) return false;
    await this.ctx.storage.put("recent", this.recent);
    this.broadcast({ type: "delete", id });
    return true;
  }

  /** 관리자: 방 비우기 */
  async clear(): Promise<number> {
    const n = this.recent.length;
    this.recent = [];
    await this.ctx.storage.delete("recent");
    this.broadcast({ type: "clear" });
    return n;
  }

  /** 테스트·관리용: 지금 접속자 수 */
  async stats(): Promise<{ online: number; messages: number }> {
    return { online: this.online(), messages: this.recent.length };
  }

  private async onJoin(ws: WebSocket, f: Extract<ClientFrame, { type: "join" }>): Promise<void> {
    const nickErr = checkNick(f.nick);
    if (nickErr) return this.send(ws, { type: "error", code: nickErr });
    const country = typeof f.country === "string" && (f.country === "XX" || isCountry(f.country)) ? f.country : null;
    if (!country) return this.send(ws, { type: "error", code: "bad_country" });
    const clientId = typeof f.clientId === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(f.clientId) ? f.clientId : crypto.randomUUID();
    const att = this.att(ws);
    const wasJoined = att.joined;
    const next: Attachment = { ...att, joined: true, uid: await hashId(clientId), nick: normalizeText(f.nick), country };
    this.save(ws, next);
    this.send(ws, { type: "welcome", you: { uid: next.uid, sid: next.sid, nick: next.nick, country }, history: this.recent, online: this.online(), people: this.people() });
    if (!wasJoined) this.broadcast({ type: "presence", online: this.online() }, ws);
  }

  private async onSay(ws: WebSocket, raw: unknown): Promise<void> {
    const att = this.att(ws);
    if (!att.joined) return this.send(ws, { type: "error", code: "not_joined" });
    const bad = checkMessage(raw);
    if (bad) return this.send(ws, { type: "error", code: bad });
    const text = normalizeText(raw as string);
    const now = Date.now();

    // 같은 IP 느슨한 상한
    if (att.ip) {
      const hits = (this.ipHits.get(att.ip) ?? []).filter((h) => now - h < IP_WINDOW_MS);
      if (hits.length >= IP_MAX) {
        this.ipHits.set(att.ip, hits);
        return this.send(ws, { type: "error", code: "rate", retryIn: IP_WINDOW_MS - (now - hits[0]) });
      }
    }

    // 사람(uid) 기준 기록과 이 소켓 기록 중 더 엄한 쪽을 씀
    const mem = this.rates.get(att.uid);
    const base = mem && mem.lastAt >= att.rate.lastAt ? { ...mem, mutedUntil: Math.max(mem.mutedUntil, att.rate.mutedUntil) } : att.rate;
    const r = rateCheck(base, now, text);
    this.rates.set(att.uid, r.state);
    this.save(ws, { ...att, rate: r.state });
    if (!r.ok) return this.send(ws, { type: "error", code: r.code, retryIn: r.retryIn });

    if (att.ip) this.ipHits.set(att.ip, [...(this.ipHits.get(att.ip) ?? []).filter((h) => now - h < IP_WINDOW_MS), now]);

    const m: ChatMessage = { id: newId(now), uid: att.uid, nick: att.nick, country: att.country, text, at: now, sid: att.sid };
    this.recent.push(m);
    if (this.recent.length > HISTORY_MAX) this.recent.splice(0, this.recent.length - HISTORY_MAX);
    await this.ctx.storage.put("recent", this.recent);
    this.broadcast({ type: "msg", m });
  }

  private joinedSockets(except?: WebSocket): WebSocket[] {
    return this.ctx.getWebSockets().filter((s) => {
      if (s === except || s.readyState !== WebSocket.OPEN) return false;
      const a = this.att(s);
      return !!a?.joined;
    });
  }

  /** 방송 받는 연결: 입장한 사람 + 보기만 하는 사람 */
  private listeners(except?: WebSocket): WebSocket[] {
    return this.ctx.getWebSockets().filter((s) => {
      if (s === except || s.readyState !== WebSocket.OPEN) return false;
      const a = this.att(s);
      return !!a && (a.joined || a.watch);
    });
  }

  /** 지금 마을에 보이는 사람(입장했고 건물 밖에 위치가 있는 연결) */
  private people(): Person[] {
    const out: Person[] = [];
    for (const s of this.joinedSockets()) {
      const a = this.att(s);
      if (a.p && !a.p.in) out.push(this.person(a, a.p));
    }
    return out;
  }

  private person(a: Attachment, p: PosState): Person {
    return { sid: a.sid, uid: a.uid, nick: a.nick, country: a.country, x: p.x, z: p.z, yaw: p.yaw, m: p.m };
  }

  private onWatch(ws: WebSocket): void {
    const att = this.att(ws);
    if (!att.watch) this.save(ws, { ...att, watch: true });
    this.send(ws, { type: "hello", sid: att.sid, people: this.people(), online: this.online() });
  }

  private onLeave(ws: WebSocket): void {
    const att = this.att(ws);
    if (!att.p) return;
    this.pending.delete(att.sid);
    const wasVisible = !att.p.in;
    this.save(ws, { ...att, p: undefined });
    if (wasVisible) this.broadcast({ type: "pleave", sid: att.sid }, ws);
  }

  private onPos(ws: WebSocket, f: Extract<ClientFrame, { type: "pos" }>): void {
    const att = this.att(ws);
    if (!att.joined) return; // 입장 전 위치는 조용히 버림(오류 프레임을 보내면 초당 10번 되돌아감)
    const now = Date.now();
    const opts = { bound: WORLD_BOUND, perSec: POS_PER_SEC, maxSpeed: MAX_SPEED, slack: MOVE_SLACK };
    let r = checkPos(f, att.p, att.pr, now, opts);
    let prev = att.p;
    if (!r.ok && r.reason === "teleport") {
      // 한 번 튄 좌표는 버리지만, 같은 사람이 계속 새 자리에서 보내면(지도 이동 등) TELEPORT_RESYNC번째에 새 자리로 다시 나타나게 함
      const tp = (att.tp ?? 0) + 1;
      if (tp < TELEPORT_RESYNC) {
        this.save(ws, { ...att, pr: r.rate, tp }, false);
        return;
      }
      r = checkPos(f, undefined, att.pr, now, opts);
      if (r.ok && prev && !prev.in) {
        this.pending.delete(att.sid);
        this.broadcast({ type: "pleave", sid: att.sid }, ws);
      }
      prev = undefined;
    }
    if (!r.ok) {
      if (r.rate !== att.pr) this.save(ws, { ...att, pr: r.rate }, false);
      return;
    }
    this.save(ws, { ...att, p: r.p, pr: r.rate, tp: 0 }, !att.p || att.p.in !== r.p.in || now - (att.sv ?? 0) > PERSIST_MS);
    const p = r.p;
    if (p.in) {
      // 건물 안으로 들어가면 다른 사람에게는 숨김
      if (prev && !prev.in) {
        this.pending.delete(att.sid);
        this.broadcast({ type: "pleave", sid: att.sid }, ws);
      }
      return;
    }
    if (!prev || prev.in) {
      this.pending.delete(att.sid);
      this.broadcast({ type: "pjoin", p: this.person(att, p) }, ws);
      return;
    }
    this.pending.set(att.sid, [att.sid, p.x, p.z, p.yaw, p.m]);
    if (!this.flushTimer) this.flushTimer = setTimeout(() => this.flushMoves(), MOVE_FLUSH_MS);
  }

  /** 입장하지 않고 보는 사람이 지금 어디쯤 보는지(가끔만 옴). 다른 사람에게는 알리지 않음 */
  private onView(ws: WebSocket, f: Extract<ClientFrame, { type: "view" }>): void {
    const att = this.att(ws);
    const { x, z } = f;
    if (typeof x !== "number" || typeof z !== "number" || !Number.isFinite(x) || !Number.isFinite(z)) return;
    const now = Date.now();
    const r = now - att.pr.win >= 1000 ? { win: now, n: 0 } : { ...att.pr };
    if (r.n >= POS_PER_SEC) return;
    r.n++;
    const c = (v: number) => Math.max(-WORLD_BOUND, Math.min(WORLD_BOUND, v));
    this.save(ws, { ...att, vx: c(x), vz: c(z), pr: r }, false);
  }

  /**
   * 모아 둔 위치 보내기. 움직인 사람이 NEAR_K명 이하면 모두에게 같은 묶음,
   * 많으면 받는 사람마다 가까운 NEAR_K명만 골라 보냄(멀리 있는 사람은 화면에 그리지 않으므로).
   */
  private flushMoves(): void {
    this.flushTimer = null;
    if (this.pending.size === 0) return;
    const l = [...this.pending.values()];
    this.pending.clear();
    if (l.length <= NEAR_K) {
      this.broadcast({ type: "moves", l });
      return;
    }
    const all = JSON.stringify({ type: "moves", l });
    // 같은 칸(CELL m)에 있는 사람은 같은 묶음을 받음: 고르기·문자열 만들기를 칸마다 한 번만
    const byCell = new Map<string, string>();
    const d = new Float64Array(l.length);
    const idx = l.map((_, i) => i);
    for (const s of this.listeners()) {
      const a = this.att(s);
      const vx = a.p && !a.p.in ? a.p.x : a.vx;
      const vz = a.p && !a.p.in ? a.p.z : a.vz;
      let msg = all;
      if (vx !== undefined && vz !== undefined) {
        const cx = Math.floor(vx / CELL);
        const cz = Math.floor(vz / CELL);
        const key = `${cx},${cz}`;
        const hit = byCell.get(key);
        if (hit) msg = hit;
        else {
          const mx = (cx + 0.5) * CELL;
          const mz = (cz + 0.5) * CELL;
          for (let i = 0; i < l.length; i++) d[i] = (l[i][1] - mx) ** 2 + (l[i][2] - mz) ** 2;
          idx.sort((i, j) => d[i] - d[j]);
          msg = JSON.stringify({ type: "moves", l: idx.slice(0, NEAR_K).map((i) => l[i]) });
          byCell.set(key, msg);
        }
      }
      try {
        s.send(msg);
      } catch {
        /* 닫히는 중 */
      }
    }
  }

  private online(except?: WebSocket): number {
    return this.joinedSockets(except).length;
  }

  private broadcast(frame: ServerFrame, except?: WebSocket): void {
    const msg = JSON.stringify(frame);
    for (const s of this.listeners(except)) {
      try {
        s.send(msg);
      } catch {
        /* 끊긴 소켓은 close 이벤트에서 정리 */
      }
    }
  }

  private broadcastPresence(leaving?: WebSocket): void {
    this.broadcast({ type: "presence", online: this.online(leaving) }, leaving);
  }

  private send(ws: WebSocket, frame: ServerFrame): void {
    try {
      ws.send(JSON.stringify(frame));
    } catch {
      /* 닫힌 소켓 */
    }
  }
}

export type { ErrorCode };
