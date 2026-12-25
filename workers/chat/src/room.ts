import { DurableObject } from "cloudflare:workers";
import type { Env } from "./env";
import { isCountry } from "../../../src/lib/seoul/countries";
import { MAX_FRAME_CHARS, PING, PONG, type ChatMessage, type ClientFrame, type ErrorCode, type ServerFrame } from "../../../src/lib/chat/protocol";
import { HISTORY_MAX, checkMessage, checkNick, emptyRate, normalizeText, rateCheck, type RateState } from "../../../src/lib/chat/rules";

/** 소켓마다 붙여 두는 정보. 객체가 잠들었다 깨도 serializeAttachment로 남아 있음 */
type Attachment = {
  joined: boolean;
  uid: string;
  nick: string;
  country: string;
  ip: string;
  rate: RateState;
};

/** 같은 IP에서 여러 이름으로 몰아 보내는 것을 막는 느슨한 상한(통신사 공유 IP를 생각해 넉넉히) */
const IP_WINDOW_MS = 10_000;
const IP_MAX = 20;

const enc = new TextEncoder();

async function hashId(clientId: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(`noonkkot:${clientId}`));
  return [...new Uint8Array(buf)].slice(0, 6).map((b) => b.toString(16).padStart(2, "0")).join("");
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
    const att: Attachment = { joined: false, uid: "", nick: "", country: "XX", ip: request.headers.get("x-chat-ip") ?? "", rate: emptyRate() };
    server.serializeAttachment(att);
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
    return this.send(ws, { type: "error", code: "bad_frame" });
  }

  async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code, "bye");
    } catch {
      /* 이미 닫힘 */
    }
    this.broadcastPresence(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    this.broadcastPresence(ws);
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
    const att = ws.deserializeAttachment() as Attachment;
    const wasJoined = att.joined;
    const next: Attachment = { ...att, joined: true, uid: await hashId(clientId), nick: normalizeText(f.nick), country };
    ws.serializeAttachment(next);
    this.send(ws, { type: "welcome", you: { uid: next.uid, nick: next.nick, country }, history: this.recent, online: this.online() });
    if (!wasJoined) this.broadcast({ type: "presence", online: this.online() }, ws);
  }

  private async onSay(ws: WebSocket, raw: unknown): Promise<void> {
    const att = ws.deserializeAttachment() as Attachment;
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
    ws.serializeAttachment({ ...att, rate: r.state });
    if (!r.ok) return this.send(ws, { type: "error", code: r.code, retryIn: r.retryIn });

    if (att.ip) this.ipHits.set(att.ip, [...(this.ipHits.get(att.ip) ?? []).filter((h) => now - h < IP_WINDOW_MS), now]);

    const m: ChatMessage = { id: newId(now), uid: att.uid, nick: att.nick, country: att.country, text, at: now };
    this.recent.push(m);
    if (this.recent.length > HISTORY_MAX) this.recent.splice(0, this.recent.length - HISTORY_MAX);
    await this.ctx.storage.put("recent", this.recent);
    this.broadcast({ type: "msg", m });
  }

  private joinedSockets(except?: WebSocket): WebSocket[] {
    return this.ctx.getWebSockets().filter((s) => {
      if (s === except || s.readyState !== WebSocket.OPEN) return false;
      const a = s.deserializeAttachment() as Attachment | null;
      return !!a?.joined;
    });
  }

  private online(except?: WebSocket): number {
    return this.joinedSockets(except).length;
  }

  private broadcast(frame: ServerFrame, except?: WebSocket): void {
    const msg = JSON.stringify(frame);
    for (const s of this.joinedSockets(except)) {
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
