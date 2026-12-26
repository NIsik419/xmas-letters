import { PING, type ChatMessage, type ErrorCode, type Move, type MoveState, type Person, type ServerFrame } from "./protocol";
import type { ChatProfile } from "./profile";

/** open은 채팅에 입장한 상태, watching은 입장 없이 마을의 다른 사람만 보는 상태 */
export type ChatStatus = "connecting" | "open" | "watching" | "reconnecting" | "rejected" | "stopped";

export type ChatEvents = {
  status?: (s: ChatStatus) => void;
  welcome?: (you: { uid: string; sid: string; nick: string; country: string }, history: ChatMessage[], online: number) => void;
  /** 마을 사람 목록 전체(입장·보기 시작·다시 연결할 때마다). me는 내 연결 ID */
  people?: (me: string, people: Person[]) => void;
  pjoin?: (p: Person) => void;
  pleave?: (sid: string) => void;
  moves?: (l: Move[]) => void;
  message?: (m: ChatMessage) => void;
  presence?: (online: number) => void;
  remove?: (id: string) => void;
  clear?: () => void;
  error?: (code: ErrorCode, retryIn?: number) => void;
};

/** 다시 붙기까지 기다리는 시간: 1초, 2초, 4초 … 최대 30초, 절반~전부 사이에서 흩뿌림 */
export function backoffDelay(attempt: number, rand: () => number = Math.random): number {
  const base = Math.min(30_000, 1000 * 2 ** Math.max(0, attempt));
  return Math.round(base / 2 + (rand() * base) / 2);
}

/** 이름·나라가 거절되면 다시 붙어도 소용없으므로 재연결을 멈춤 */
const FATAL: ReadonlySet<ErrorCode> = new Set(["nick_length", "nick_chars", "nick_banned", "bad_country"]);

type WSLike = {
  readyState: number;
  send(data: string): void;
  close(code?: number, reason?: string): void;
  onopen: ((ev: unknown) => void) | null;
  onclose: ((ev: unknown) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
};
type WSCtor = new (url: string) => WSLike;

const PING_MS = 40_000;

/**
 * 광장 채팅 연결 하나. 끊기면 지수 백오프로 다시 붙고, 다시 붙으면 자동으로 다시 입장합니다.
 * 채팅 서버가 죽어 있어도 예외를 밖으로 던지지 않습니다(마을·카드는 그대로).
 */
export class ChatClient {
  private ws: WSLike | null = null;
  private attempt = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private stopped = true;
  private state: ChatStatus = "stopped";
  /** 서버가 아바타 동기화를 아는지(입장 응답에 people이 있으면). 예전 서버에는 위치를 보내지 않음 */
  private presence = false;

  constructor(
    private readonly url: string,
    private profile: ChatProfile | null,
    private readonly ev: ChatEvents,
    private readonly WS: WSCtor = (globalThis as unknown as { WebSocket: WSCtor }).WebSocket,
    // 브라우저의 setTimeout은 window가 아닌 객체에서 부르면 Illegal invocation이 나므로 감싸서 둠
    private readonly timers: { set: typeof setTimeout; clear: typeof clearTimeout } = {
      set: ((fn: () => void, ms?: number) => setTimeout(fn, ms)) as typeof setTimeout,
      clear: ((id?: ReturnType<typeof setTimeout>) => clearTimeout(id)) as typeof clearTimeout,
    },
  ) {}

  get status(): ChatStatus {
    return this.state;
  }

  start(): void {
    if (!this.stopped) return;
    this.stopped = false;
    this.attempt = 0;
    this.open();
  }

  stop(): void {
    this.stopped = true;
    this.clearTimers();
    const ws = this.ws;
    this.ws = null;
    try {
      ws?.close(1000, "bye");
    } catch {
      /* 무시 */
    }
    this.setStatus("stopped");
  }

  /** 지금 바로 다시 붙기(네트워크가 돌아왔을 때) */
  retryNow(): void {
    if (this.stopped || this.state === "open" || this.state === "rejected") return;
    if (this.retryTimer) this.timers.clear(this.retryTimer);
    this.retryTimer = null;
    this.open();
  }

  /** 이름이나 나라를 바꿔 다시 입장(보기만 하던 연결이면 그 연결로 입장) */
  rejoin(profile: ChatProfile): void {
    this.profile = profile;
    if ((this.state === "open" || this.state === "watching") && this.ws) this.send({ type: "join", ...profile });
    else {
      this.stop();
      this.start();
    }
  }

  /** 내 위치 보내기(입장한 상태에서만) */
  pos(x: number, z: number, yaw: number, m: MoveState, inside: boolean): boolean {
    if (this.state !== "open" || !this.ws || !this.presence) return false;
    return this.send(inside ? { type: "pos", x, z, yaw, m, in: true } : { type: "pos", x, z, yaw, m });
  }

  /** 입장 전, 지금 보는 곳 알리기(가까운 사람 위치만 받으려고) */
  view(x: number, z: number): boolean {
    if (this.state !== "watching" || !this.ws) return false;
    return this.send({ type: "view", x, z });
  }

  /** 마을에서 내 아바타 빼기 */
  leave(): void {
    if (this.state === "open") this.send({ type: "leave" });
  }

  say(text: string): boolean {
    if (this.state !== "open" || !this.ws) return false;
    return this.send({ type: "say", text });
  }

  private send(o: unknown): boolean {
    try {
      this.ws?.send(JSON.stringify(o));
      return true;
    } catch {
      return false;
    }
  }

  private setStatus(s: ChatStatus): void {
    if (this.state === s) return;
    this.state = s;
    this.ev.status?.(s);
  }

  private clearTimers(): void {
    if (this.retryTimer) this.timers.clear(this.retryTimer);
    if (this.pingTimer) clearInterval(this.pingTimer);
    this.retryTimer = null;
    this.pingTimer = null;
  }

  private open(): void {
    this.setStatus(this.attempt === 0 ? "connecting" : "reconnecting");
    let ws: WSLike;
    try {
      ws = new this.WS(this.url);
    } catch {
      this.scheduleRetry();
      return;
    }
    this.ws = ws;
    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.send(this.profile ? { type: "join", ...this.profile } : { type: "watch" });
    };
    ws.onmessage = (e) => {
      if (this.ws !== ws || typeof e.data !== "string") return;
      let f: ServerFrame;
      try {
        f = JSON.parse(e.data) as ServerFrame;
      } catch {
        return;
      }
      this.handle(f);
    };
    ws.onerror = () => {
      /* close가 뒤따름 */
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      if (this.pingTimer) clearInterval(this.pingTimer);
      this.pingTimer = null;
      if (this.stopped || this.state === "rejected") return;
      this.scheduleRetry();
    };
  }

  private scheduleRetry(): void {
    if (this.stopped) return;
    this.setStatus("reconnecting");
    const wait = backoffDelay(this.attempt++);
    this.retryTimer = this.timers.set(() => {
      this.retryTimer = null;
      if (!this.stopped) this.open();
    }, wait);
  }

  private handle(f: ServerFrame): void {
    switch (f.type) {
      case "welcome":
        this.attempt = 0;
        this.setStatus("open");
        if (!this.pingTimer) this.pingTimer = setInterval(() => this.ws?.send(PING), PING_MS);
        this.ev.welcome?.(f.you, f.history, f.online);
        this.presence = Array.isArray(f.people);
        if (this.presence) this.ev.people?.(f.you.sid, f.people);
        break;
      case "hello":
        this.presence = true;
        this.attempt = 0;
        this.setStatus("watching");
        if (!this.pingTimer) this.pingTimer = setInterval(() => this.ws?.send(PING), PING_MS);
        this.ev.presence?.(f.online);
        this.ev.people?.(f.sid, f.people);
        break;
      case "pjoin":
        this.ev.pjoin?.(f.p);
        break;
      case "pleave":
        this.ev.pleave?.(f.sid);
        break;
      case "moves":
        this.ev.moves?.(f.l);
        break;
      case "msg":
        this.ev.message?.(f.m);
        break;
      case "presence":
        this.ev.presence?.(f.online);
        break;
      case "delete":
        this.ev.remove?.(f.id);
        break;
      case "clear":
        this.ev.clear?.();
        break;
      case "error":
        if (FATAL.has(f.code)) {
          this.setStatus("rejected");
          this.clearTimers();
          const ws = this.ws;
          this.ws = null;
          try {
            ws?.close(1000, "rejected");
          } catch {
            /* 무시 */
          }
        }
        this.ev.error?.(f.code, f.retryIn);
        break;
    }
  }
}
