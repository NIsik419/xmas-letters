import { SELF, env } from "cloudflare:test";
import { describe, expect, it, vi, afterEach } from "vitest";
import { connect, join, sleep, ORIGIN } from "./helpers";
import { HISTORY_MAX, MESSAGE_MAX } from "../../../src/lib/chat/rules";
import { originAllowed } from "../src/index";

afterEach(() => vi.useRealTimers());

let roomN = 0;
const room = () => `t${++roomN}-${Math.random().toString(36).slice(2, 7)}`;

describe("입장", () => {
  it("닉네임과 나라로 입장하면 최근 메시지와 접속자 수를 받는다", async () => {
    const r = room();
    const a = await connect(r);
    const w = await join(a, "Alex", "US");
    expect(w).toMatchObject({ type: "welcome", you: { nick: "Alex", country: "US" }, history: [], online: 1 });
    const b = await connect(r);
    const wb = await join(b, "민지", "KR");
    expect(wb).toMatchObject({ type: "welcome", online: 2 });
    // 먼저 들어온 사람은 접속자 수 변화만 받는다(입장 알림 메시지는 쌓지 않음)
    expect(await a.next((f) => f.type === "presence")).toEqual({ type: "presence", online: 2 });
    b.close();
    expect(await a.next((f) => f.type === "presence")).toEqual({ type: "presence", online: 1 });
    a.close();
  });

  it("닉네임 2~12자, 금칙어·운영자 사칭, 모르는 나라를 거절한다", async () => {
    const a = await connect(room());
    expect(await join(a, "A")).toEqual({ type: "error", code: "nick_length" });
    expect(await join(a, "abcdefghijklm")).toEqual({ type: "error", code: "nick_length" });
    expect(await join(a, "f.u.c.k")).toMatchObject({ type: "error" });
    expect(await join(a, "병신이")).toEqual({ type: "error", code: "nick_banned" });
    expect(await join(a, "관리자")).toEqual({ type: "error", code: "nick_banned" });
    expect(await join(a, "Alex", "ZZ")).toEqual({ type: "error", code: "bad_country" });
    expect(await join(a, "Alex", "XX")).toMatchObject({ type: "welcome" });
    a.close();
  });

  it("입장 전에는 말할 수 없다", async () => {
    const a = await connect(room());
    a.send({ type: "say", text: "hi" });
    expect(await a.next()).toEqual({ type: "error", code: "not_joined" });
    a.close();
  });

  it("허용하지 않은 Origin과 Origin 없는 연결은 막는다", async () => {
    const res = await SELF.fetch("http://chat.test/rooms/plaza/ws", { headers: { Upgrade: "websocket", Origin: "https://evil.example" } });
    expect(res.status).toBe(403);
    const res2 = await SELF.fetch("http://chat.test/rooms/plaza/ws", { headers: { Upgrade: "websocket" } });
    expect(res2.status).toBe(403);
    expect(originAllowed("https://a.vercel.app", "https://a.vercel.app, https://chat.example.com")).toBe(true);
    expect(originAllowed("https://b.vercel.app", "https://a.vercel.app")).toBe(false);
    expect(originAllowed("http://localhost:5173", undefined)).toBe(true);
    expect(originAllowed("https://x.com", "")).toBe(false);
  });

  it("방 ID 규칙에 맞지 않으면 404", async () => {
    const res = await SELF.fetch("http://chat.test/rooms/Bad_Room/ws", { headers: { Upgrade: "websocket", Origin: ORIGIN } });
    expect(res.status).toBe(404);
  });
});

describe("메시지 방송", () => {
  it("한 사람이 말하면 방 안 모두가 같은 메시지를 받는다(나라 포함)", async () => {
    const r = room();
    const a = await connect(r);
    const b = await connect(r);
    const wa = await join(a, "Alex", "US");
    await join(b, "Mai", "VN");
    a.send({ type: "say", text: "  Merry   Christmas from Seoul!  " });
    const ma = await a.next((f) => f.type === "msg");
    const mb = await b.next((f) => f.type === "msg");
    expect(ma).toEqual(mb);
    expect(mb).toMatchObject({ type: "msg", m: { nick: "Alex", country: "US", text: "Merry Christmas from Seoul!" } });
    if (wa.type === "welcome" && mb.type === "msg") expect(mb.m.uid).toBe(wa.you.uid);
    a.close();
    b.close();
  });

  it("다른 방에는 가지 않는다", async () => {
    const a = await connect(room());
    const b = await connect(room());
    await join(a, "Alex");
    await join(b, "Mai");
    a.send({ type: "say", text: "only here" });
    await a.next((f) => f.type === "msg");
    await sleep(150);
    expect(b.frames.some((f) => f.type === "msg")).toBe(false);
    a.close();
    b.close();
  });

  it("최근 100개만 남기고, 새로 들어온 사람은 그 100개를 받는다", async () => {
    const r = room();
    const id = env.CHAT_ROOM.idFromName(r);
    const stub = env.CHAT_ROOM.get(id);
    // 120개를 넣기 위해 도배 제한을 피하려고 사람(clientId)을 바꿔 가며 보낸다
    for (let i = 0; i < 120; i++) {
      const c = await connect(r);
      await join(c, `user${i % 10}x`, "US", `bulk-client-${i}-abcdef`);
      c.send({ type: "say", text: `message number ${i}` });
      await c.next((f) => f.type === "msg");
      c.close();
    }
    const fresh = await connect(r);
    const w = await join(fresh, "Late", "JP");
    expect(w.type).toBe("welcome");
    if (w.type === "welcome") {
      expect(w.history).toHaveLength(HISTORY_MAX);
      expect(w.history[0].text).toBe("message number 20");
      expect(w.history[99].text).toBe("message number 119");
    }
    expect((await stub.stats()).messages).toBe(HISTORY_MAX);
    fresh.close();
  });
});

describe("안전장치", () => {
  it("서버에서 길이를 다시 검사한다(200자 넘으면 거절, 200자는 통과)", async () => {
    const a = await connect(room());
    await join(a, "Alex");
    a.send({ type: "say", text: "가".repeat(MESSAGE_MAX + 1) });
    expect(await a.next()).toEqual({ type: "error", code: "length" });
    a.send({ type: "say", text: "가".repeat(MESSAGE_MAX) });
    expect(await a.next((f) => f.type === "msg" || f.type === "error")).toMatchObject({ type: "msg" });
    a.send({ type: "say", text: "" });
    expect(await a.next((f) => f.type === "error")).toEqual({ type: "error", code: "empty" });
    a.send("x".repeat(5000));
    expect(await a.next((f) => f.type === "error")).toEqual({ type: "error", code: "bad_frame" });
    a.close();
  });

  it("금칙어, 링크, 전화번호를 막는다", async () => {
    const a = await connect(room());
    await join(a, "Alex");
    a.send({ type: "say", text: "what the F u c k" });
    expect(await a.next()).toEqual({ type: "error", code: "banned" });
    a.send({ type: "say", text: "야 씨발 뭐야" });
    expect(await a.next()).toEqual({ type: "error", code: "banned" });
    a.send({ type: "say", text: "visit https://example.com" });
    expect(await a.next()).toEqual({ type: "error", code: "link" });
    a.send({ type: "say", text: "join discord.gg/abc" });
    expect(await a.next()).toEqual({ type: "error", code: "link" });
    a.send({ type: "say", text: "call me 010-1234-5678" });
    expect(await a.next()).toEqual({ type: "error", code: "phone" });
    a.send({ type: "say", text: "+82 10 1234 5678" });
    expect(await a.next()).toEqual({ type: "error", code: "phone" });
    // 보통 문장은 통과(시발점, 큰 숫자, 시간)
    a.send({ type: "say", text: "시발점에서 2026년 12월 25일 10:30에 100000000원 이야기" });
    expect(await a.next()).toMatchObject({ type: "msg" });
    a.close();
  });

  it("2초에 1개만 보낼 수 있고, 같은 말 반복은 막는다", async () => {
    const a = await connect(room());
    await join(a, "Alex");
    a.send({ type: "say", text: "hello" });
    expect(await a.next()).toMatchObject({ type: "msg" });
    a.send({ type: "say", text: "again" });
    const e = await a.next();
    expect(e).toMatchObject({ type: "error", code: "rate" });
    if (e.type === "error") expect(e.retryIn).toBeGreaterThan(0);
    await sleep(2100);
    a.send({ type: "say", text: "HELLO!!" });
    expect(await a.next()).toMatchObject({ type: "error", code: "dup" });
    a.send({ type: "say", text: "something new" });
    expect(await a.next()).toMatchObject({ type: "msg" });
    a.close();
  }, 10_000);

  it("짧은 시간에 몰아 보내면 잠시 말하기를 막는다", async () => {
    const a = await connect(room());
    await join(a, "Spam");
    for (let i = 0; i < 7; i++) a.send({ type: "say", text: `spam ${i}` });
    const got: string[] = [];
    for (let i = 0; i < 7; i++) {
      const f = await a.next();
      got.push(f.type === "error" ? f.code : f.type);
    }
    expect(got[0]).toBe("msg");
    expect(got).toContain("muted");
    // 막힌 동안에는 다른 말도 거절
    a.send({ type: "say", text: "let me talk" });
    expect(await a.next()).toMatchObject({ type: "error", code: "muted" });
    a.close();
  });

  it("탭을 새로 열어도(같은 브라우저) 2초 제한이 이어진다", async () => {
    const r = room();
    const a = await connect(r);
    const b = await connect(r);
    await join(a, "Alex", "US", "same-browser-123456");
    await join(b, "Alex", "US", "same-browser-123456");
    a.send({ type: "say", text: "first" });
    await a.next((f) => f.type === "msg");
    b.send({ type: "say", text: "second" });
    expect(await b.next((f) => f.type === "error")).toMatchObject({ code: "rate" });
    a.close();
    b.close();
  });
});

describe("관리자", () => {
  it("토큰이 맞을 때만 메시지 삭제·방 비우기를 할 수 있고, 모두에게 알린다", async () => {
    const r = room();
    const a = await connect(r);
    await join(a, "Alex");
    a.send({ type: "say", text: "to be removed" });
    const m = await a.next((f) => f.type === "msg");
    if (m.type !== "msg") throw new Error("no msg");

    const noAuth = await SELF.fetch(`http://chat.test/rooms/${r}/admin/messages/${m.m.id}`, { method: "DELETE" });
    expect(noAuth.status).toBe(401);
    const wrong = await SELF.fetch(`http://chat.test/rooms/${r}/admin/clear`, { method: "POST", headers: { Authorization: "Bearer nope" } });
    expect(wrong.status).toBe(401);

    const auth = { Authorization: "Bearer test-admin-token" };
    const del = await SELF.fetch(`http://chat.test/rooms/${r}/admin/messages/${m.m.id}`, { method: "DELETE", headers: auth });
    expect(await del.json()).toEqual({ deleted: true });
    expect(await a.next((f) => f.type === "delete")).toEqual({ type: "delete", id: m.m.id });

    const stats = await SELF.fetch(`http://chat.test/rooms/${r}/admin/stats`, { headers: auth });
    expect(await stats.json()).toEqual({ online: 1, messages: 0 });

    const clr = await SELF.fetch(`http://chat.test/rooms/${r}/admin/clear`, { method: "POST", headers: auth });
    expect(clr.status).toBe(200);
    expect(await a.next((f) => f.type === "clear")).toEqual({ type: "clear" });
    a.close();
  });
});

describe("잠들기", () => {
  it("객체가 잠들었다 깨도(메모리 비움) 입장 정보와 최근 메시지가 남는다", async () => {
    const { evictDurableObject } = await import("cloudflare:test");
    const r = room();
    const a = await connect(r);
    await join(a, "Alex", "US");
    a.send({ type: "say", text: "before sleep" });
    await a.next((f) => f.type === "msg");
    await evictDurableObject(env.CHAT_ROOM.get(env.CHAT_ROOM.idFromName(r)));
    await sleep(2100);
    a.send({ type: "say", text: "after wake" });
    const f = await a.next((x) => x.type === "msg" || x.type === "error", 3000);
    expect(f).toMatchObject({ type: "msg", m: { nick: "Alex", text: "after wake" } });
    const b = await connect(r);
    const w = await join(b, "Mai", "VN");
    if (w.type === "welcome") expect(w.history.map((m) => m.text)).toEqual(["before sleep", "after wake"]);
    a.close();
    b.close();
  }, 10_000);
});
