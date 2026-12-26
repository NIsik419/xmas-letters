import { describe, expect, it } from "vitest";
import { ChatClient, backoffDelay, type ChatStatus } from "@/lib/chat/client";
import { chatBaseUrl, chatRoomUrl } from "@/lib/chat/config";

class FakeWS {
  static all: FakeWS[] = [];
  readyState = 0;
  sent: string[] = [];
  onopen: ((e: unknown) => void) | null = null;
  onclose: ((e: unknown) => void) | null = null;
  onerror: ((e: unknown) => void) | null = null;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  constructor(public url: string) {
    FakeWS.all.push(this);
  }
  send(d: string) {
    this.sent.push(d);
  }
  close() {
    this.readyState = 3;
  }
  // 테스트용
  openUp() {
    this.readyState = 1;
    this.onopen?.({});
  }
  recv(o: unknown) {
    this.onmessage?.({ data: JSON.stringify(o) });
  }
  drop() {
    this.readyState = 3;
    this.onclose?.({});
  }
}

function setup() {
  FakeWS.all = [];
  const timers: { fn: () => void; ms: number }[] = [];
  const statuses: ChatStatus[] = [];
  const got: string[] = [];
  const c = new ChatClient(
    "ws://localhost:8787/rooms/plaza/ws",
    { nick: "Alex", country: "US", clientId: "abcdefgh1234" },
    { status: (s) => statuses.push(s), message: (m) => got.push(m.text), error: (code) => got.push(`error:${code}`) },
    FakeWS as never,
    { set: ((fn: () => void, ms: number) => (timers.push({ fn, ms }), timers.length)) as never, clear: (() => {}) as never },
  );
  return { c, timers, statuses, got };
}

describe("채팅 연결", () => {
  it("주소가 없거나 이상하면 채팅을 숨긴다", () => {
    expect(chatBaseUrl(undefined)).toBe("");
    expect(chatBaseUrl("")).toBe("");
    expect(chatBaseUrl("https://chat.example.com")).toBe("");
    expect(chatBaseUrl("wss://chat.example.com/")).toBe("wss://chat.example.com");
    expect(chatRoomUrl("ws://localhost:8787")).toBe("ws://localhost:8787/rooms/plaza/ws");
    expect(chatRoomUrl("ws://localhost:8787", "Bad Room")).toBe("");
  });

  it("다시 붙는 간격은 1초부터 두 배씩, 최대 30초", () => {
    expect(backoffDelay(0, () => 1)).toBe(1000);
    expect(backoffDelay(0, () => 0)).toBe(500);
    expect(backoffDelay(3, () => 1)).toBe(8000);
    expect(backoffDelay(10, () => 1)).toBe(30_000);
  });

  it("열리면 입장하고, 끊기면 백오프로 다시 붙어 다시 입장한다", () => {
    const { c, timers, statuses, got } = setup();
    c.start();
    const a = FakeWS.all[0];
    a.openUp();
    expect(JSON.parse(a.sent[0])).toEqual({ type: "join", nick: "Alex", country: "US", clientId: "abcdefgh1234" });
    a.recv({ type: "welcome", you: { uid: "u1", nick: "Alex", country: "US" }, history: [], online: 1 });
    expect(c.status).toBe("open");
    a.recv({ type: "msg", m: { id: "1", uid: "u2", nick: "Mai", country: "VN", text: "hi", at: 1 } });
    expect(got).toEqual(["hi"]);
    expect(c.say("hello")).toBe(true);

    a.drop();
    expect(c.status).toBe("reconnecting");
    expect(c.say("lost")).toBe(false);
    expect(timers).toHaveLength(1);
    timers[0].fn();
    const b = FakeWS.all[1];
    b.drop();
    expect(timers).toHaveLength(2);
    expect(timers[1].ms).toBeGreaterThanOrEqual(1000); // 두 번째 시도는 더 오래 기다림
    timers[1].fn();
    const d = FakeWS.all[2];
    d.openUp();
    expect(JSON.parse(d.sent[0]).type).toBe("join");
    d.recv({ type: "welcome", you: { uid: "u1", nick: "Alex", country: "US" }, history: [], online: 2 });
    expect(statuses).toEqual(["connecting", "open", "reconnecting", "open"]);
    c.stop();
  });

  it("이름이 거절되면 다시 붙지 않는다", () => {
    const { c, timers, got } = setup();
    c.start();
    const a = FakeWS.all[0];
    a.openUp();
    a.recv({ type: "error", code: "nick_banned" });
    expect(c.status).toBe("rejected");
    a.drop();
    expect(timers).toHaveLength(0);
    expect(got).toEqual(["error:nick_banned"]);
  });

  it("서버가 없어 생성자에서 실패해도 예외 없이 다시 시도한다", () => {
    FakeWS.all = [];
    const timers: (() => void)[] = [];
    class Broken {
      constructor() {
        throw new Error("refused");
      }
    }
    const c = new ChatClient("ws://x/rooms/plaza/ws", { nick: "Al", country: "US", clientId: "abcdefgh1234" }, {}, Broken as never, {
      set: ((fn: () => void) => (timers.push(fn), 1)) as never,
      clear: (() => {}) as never,
    });
    expect(() => c.start()).not.toThrow();
    expect(c.status).toBe("reconnecting");
    expect(timers).toHaveLength(1);
    c.stop();
  });
});

describe("다시 붙기 타이머", () => {
  it("기본 타이머는 다른 객체에서 불러도 동작한다(브라우저 Illegal invocation 방지)", () => {
    const orig = globalThis.setTimeout;
    const strict = function (this: unknown, fn: () => void, ms?: number) {
      if (this !== undefined && this !== globalThis) throw new TypeError("Illegal invocation");
      return orig(fn, ms);
    };
    globalThis.setTimeout = strict as unknown as typeof setTimeout;
    try {
      FakeWS.all = [];
      const c = new ChatClient("ws://x/rooms/plaza/ws", null, {}, FakeWS as never);
      c.start();
      FakeWS.all[0].drop();
      expect(c.status).toBe("reconnecting");
      c.stop();
    } finally {
      globalThis.setTimeout = orig;
    }
  });
});
