import { describe, expect, it } from "vitest";
import { ChatHub } from "@/lib/chat/hub";
import { presenceOn } from "@/lib/chat/config";
import { bubbleText, moveState, nearest, pushSample, sampleAt, INTERP_DELAY, LABEL_LIMITS, MAX_AVATARS, type Sample } from "@/lib/world/remoteInterp";
import { checkPos } from "@/lib/chat/rules";
import type { Person } from "@/lib/chat/protocol";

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
  openUp() {
    this.readyState = 1;
    this.onopen?.({});
  }
  recv(o: unknown) {
    this.onmessage?.({ data: JSON.stringify(o) });
  }
}

const P = (sid: string, x = 0, z = 30): Person => ({ sid, uid: "u" + sid, nick: "N" + sid, country: "KR", x, z, yaw: 0, m: 0 });

describe("마을 아바타 연결", () => {
  it("처음에는 보기만 하고, 채팅에 입장하면 같은 연결로 입장한다", () => {
    FakeWS.all = [];
    const hub = new ChatHub("ws://x/rooms/plaza/ws", FakeWS as never);
    const seen: string[] = [];
    hub.on({ people: (me, list) => seen.push(`${me}:${list.map((p) => p.sid).join(",")}`), pjoin: (p) => seen.push("+" + p.sid), pleave: (s) => seen.push("-" + s) });
    hub.retain();
    hub.watch();
    const ws = FakeWS.all[0];
    ws.openUp();
    expect(JSON.parse(ws.sent[0])).toEqual({ type: "watch" });
    ws.recv({ type: "hello", sid: "w1", people: [P("a")], online: 1 });
    expect(hub.status).toBe("watching");
    expect(hub.client.pos(1, 2, 0, 1, false)).toBe(false); // 입장 전에는 위치를 보내지 않음
    hub.join({ nick: "Alex", country: "US", clientId: "abcdefgh1234" });
    expect(FakeWS.all).toHaveLength(1);
    expect(JSON.parse(ws.sent[1])).toMatchObject({ type: "join", nick: "Alex" });
    ws.recv({ type: "welcome", you: { uid: "u1", sid: "w1", nick: "Alex", country: "US" }, history: [], online: 2, people: [P("a")] });
    expect(hub.status).toBe("open");
    expect(hub.client.pos(1, 2, 0.5, 1, false)).toBe(true);
    expect(JSON.parse(ws.sent[2])).toEqual({ type: "pos", x: 1, z: 2, yaw: 0.5, m: 1 });
    hub.client.pos(1, 2, 0.5, 0, true);
    expect(JSON.parse(ws.sent[3])).toMatchObject({ in: true });
    ws.recv({ type: "pjoin", p: P("b") });
    ws.recv({ type: "pleave", sid: "a" });
    expect(seen).toEqual(["w1:a", "w1:a", "+b", "-a"]);
    expect(hub.release()).toBe(true);
  });

  it("예전 채팅 서버(입장 응답에 people 없음)에는 위치를 보내지 않는다", () => {
    FakeWS.all = [];
    const hub = new ChatHub("ws://x/rooms/plaza/ws", FakeWS as never);
    hub.retain();
    hub.join({ nick: "Alex", country: "US", clientId: "abcdefgh1234" });
    const ws = FakeWS.all[0];
    ws.openUp();
    ws.recv({ type: "welcome", you: { uid: "u1", nick: "Alex", country: "US" }, history: [], online: 1 });
    expect(hub.status).toBe("open");
    expect(hub.client.say("hi")).toBe(true);
    expect(hub.client.pos(1, 2, 0, 1, false)).toBe(false);
    hub.release();
  });

  it("주소 끝 ?presence=0이면 아바타만 끈다", () => {
    expect(presenceOn("")).toBe(true);
    expect(presenceOn("?presence=0")).toBe(false);
  });
});

describe("위치 검사(서버와 같은 규칙)", () => {
  const o = { bound: 45.5, perSec: 10, maxSpeed: 12, slack: 1.5 };
  const r0 = { win: 0, n: 0 };
  it("경계 밖, 숫자 아님, 순간이동을 거절한다", () => {
    expect(checkPos({ x: 46, z: 0, yaw: 0, m: 0 }, undefined, r0, 1000, o)).toMatchObject({ ok: false, reason: "bounds" });
    expect(checkPos({ x: Infinity, z: 0, yaw: 0, m: 0 }, undefined, r0, 1000, o)).toMatchObject({ ok: false, reason: "bad" });
    const a = checkPos({ x: 0, z: 0, yaw: 7, m: 1 }, undefined, r0, 1000, o);
    expect(a.ok && a.p.yaw).toBeCloseTo(7 - 2 * Math.PI, 2);
    if (!a.ok) throw new Error();
    expect(checkPos({ x: 10, z: 0, yaw: 0, m: 1 }, a.p, a.rate, 1100, o)).toMatchObject({ ok: false, reason: "teleport" });
    expect(checkPos({ x: 1, z: 0, yaw: 0, m: 2 }, a.p, a.rate, 1100, o)).toMatchObject({ ok: true });
    // 건물에서 나올 때는 멀어도 받아 줌
    expect(checkPos({ x: 30, z: 0, yaw: 0, m: 0 }, { ...a.p, in: true }, a.rate, 1100, o)).toMatchObject({ ok: true });
  });
  it("1초에 10번까지", () => {
    let rate = r0;
    let ok = 0;
    for (let i = 0; i < 15; i++) {
      const r = checkPos({ x: 0, z: 0, yaw: 0, m: 0 }, undefined, rate, 5000 + i * 10, o);
      rate = r.rate;
      if (r.ok) ok++;
    }
    expect(ok).toBe(10);
    expect(checkPos({ x: 0, z: 0, yaw: 0, m: 0 }, undefined, rate, 6001, o).ok).toBe(true);
  });
});

describe("아바타 보간", () => {
  const s = (t: number, x: number, m = 1): Sample => ({ t, x, z: 0, yaw: 0, m });
  it("두 표본 사이를 이어 그려 부드럽게 움직인다", () => {
    let b: Sample[] = [];
    for (let i = 0; i <= 4; i++) b = pushSample(b, s(i * 125, i * 0.5));
    const xs = [];
    for (let t = 250; t <= 600; t += 16) xs.push(sampleAt(b, t + INTERP_DELAY).x);
    for (let i = 1; i < xs.length; i++) {
      expect(xs[i]).toBeGreaterThanOrEqual(xs[i - 1]); // 뒤로 튀지 않음
      expect(xs[i] - xs[i - 1]).toBeLessThan(0.1); // 한 프레임에 크게 뛰지 않음
    }
    expect(sampleAt(b, 250 + INTERP_DELAY).x).toBeCloseTo(1, 5);
  });
  it("표본이 끊기면 잠깐만 이어 가고 멈춘다, 서 있으면 앞지르지 않는다", () => {
    const b = [s(0, 0), s(125, 0.5)];
    expect(sampleAt(b, 125 + INTERP_DELAY + 80).x).toBeGreaterThan(0.5);
    expect(sampleAt(b, 125 + INTERP_DELAY + 5000).x).toBeLessThan(1.2);
    const still = [s(0, 0, 1), s(125, 0.5, 0)];
    expect(sampleAt(still, 125 + INTERP_DELAY + 100).x).toBe(0.5);
  });
  it("멀리 튀면(다시 나타남) 이어 그리지 않고 바로 옮긴다", () => {
    const b = pushSample([s(0, 0), s(125, 0.5)], s(250, 20));
    expect(b).toHaveLength(1);
    expect(sampleAt(b, 260).x).toBe(20);
  });
  it("가까운 30명만 그리고, 품질이 낮을수록 이름표·말풍선을 줄인다", () => {
    const many = Array.from({ length: 200 }, (_, i) => ({ id: i, x: i, z: 0 }));
    const near = nearest(many, { x: 0, z: 0 }, MAX_AVATARS);
    expect(near).toHaveLength(30);
    expect(near[29].id).toBe(29);
    for (let i = 1; i < LABEL_LIMITS.length; i++) {
      expect(LABEL_LIMITS[i].tags).toBeGreaterThan(LABEL_LIMITS[i - 1].tags);
      expect(LABEL_LIMITS[i].bubbles).toBeGreaterThan(LABEL_LIMITS[i - 1].bubbles);
    }
  });
  it("걷기 상태와 말풍선 글", () => {
    expect([moveState(0), moveState(3.5), moveState(7.6)]).toEqual([0, 1, 2]);
    expect(bubbleText("안녕하세요")).toBe("안녕하세요");
    expect([...bubbleText("가".repeat(40))]).toHaveLength(26);
  });
});
