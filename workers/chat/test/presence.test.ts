import { describe, expect, it } from "vitest";
import { connect, join, sleep } from "./helpers";
import type { Move, Person, ServerFrame } from "../../../src/lib/chat/protocol";

let roomN = 0;
const room = () => `p${++roomN}-${Math.random().toString(36).slice(2, 7)}`;
const pos = (x: number, z: number, extra: Record<string, unknown> = {}) => ({ type: "pos", x, z, yaw: 0.5, m: 1, ...extra });
const movesOf = (frames: ServerFrame[], sid: string): Move[] =>
  frames.flatMap((f) => (f.type === "moves" ? f.l.filter((m) => m[0] === sid) : []));

async function two(r = room()) {
  const a = await connect(r);
  const wa = await join(a, "Alex", "US");
  const b = await connect(r);
  const wb = await join(b, "민지", "KR");
  if (wa.type !== "welcome" || wb.type !== "welcome") throw new Error("join failed");
  return { r, a, b, sa: wa.you.sid, sb: wb.you.sid };
}

describe("아바타 동기화", () => {
  it("입장하면 지금 마을에 있는 사람 목록(스냅샷)을 받는다", async () => {
    const { r, a, b, sa } = await two();
    a.send(pos(1, 30));
    const pj = await b.next((f) => f.type === "pjoin");
    expect(pj).toMatchObject({ type: "pjoin", p: { sid: sa, nick: "Alex", country: "US", x: 1, z: 30, m: 1 } });
    const c = await connect(r);
    const wc = await join(c, "Sora", "JP");
    expect(wc.type).toBe("welcome");
    const people = (wc as Extract<ServerFrame, { type: "welcome" }>).people;
    expect(people.map((p: Person) => p.nick)).toEqual(["Alex"]); // 위치를 안 보낸 민지는 아직 안 보임
    expect(people[0]).toMatchObject({ x: 1, z: 30, yaw: 0.5 });
    // 입장 없이 보기만 해도 같은 목록을 받는다
    const w = await connect(r);
    w.send({ type: "watch" });
    expect(await w.next((f) => f.type === "hello")).toMatchObject({ type: "hello", people: [{ nick: "Alex" }], online: 3 });
    for (const x of [a, b, c, w]) x.close();
  });

  it("위치를 보내면 다른 사람에게 묶어서 방송한다(내 입장 알림은 나에게 오지 않음)", async () => {
    const { a, b, sa } = await two();
    a.send(pos(0, 30));
    await b.next((f) => f.type === "pjoin");
    a.send(pos(0.5, 30.5, { m: 2, yaw: 3.5 }));
    const mv = await b.next((f) => f.type === "moves");
    expect(mv).toEqual({ type: "moves", l: [[sa, 0.5, 30.5, expect.closeTo(3.5 - 2 * Math.PI, 2), 2]] });
    await sleep(250);
    expect(a.frames.some((f) => f.type === "pjoin")).toBe(false);
    a.close();
    b.close();
  });

  it("마을 경계 밖 좌표와 숫자가 아닌 값은 버린다", async () => {
    const { a, b, sa } = await two();
    a.send(pos(0, 44));
    await b.next((f) => f.type === "pjoin");
    a.send(pos(0, 46)); // 경계(45.5) 밖
    a.send(pos(-50, 0));
    a.send({ type: "pos", x: "1", z: 0, yaw: 0, m: 1 });
    a.send({ type: "pos", x: Number.NaN, z: 0, yaw: 0, m: 1 });
    a.send({ type: "pos", x: 0, z: 44, yaw: 0, m: 7 });
    await sleep(300);
    expect(movesOf(b.frames, sa)).toEqual([]);
    a.close();
    b.close();
  });

  it("순간이동(너무 빠른 이동)은 버리고, 건물에 들어갔다 나오면 다시 받아 준다", async () => {
    const { a, b, sa } = await two();
    a.send(pos(0, 30));
    await b.next((f) => f.type === "pjoin");
    a.send(pos(0, 0)); // 바로 30m
    await sleep(300);
    expect(movesOf(b.frames, sa)).toEqual([]);
    a.send(pos(0.5, 29.5)); // 정상 걸음은 통과(튄 좌표 하나는 버리고 원래 자리에서 계속)
    expect(movesOf([await b.next((f) => f.type === "moves")], sa)[0].slice(0, 3)).toEqual([sa, 0.5, 29.5]);
    // 건물 안: 다른 사람에게는 사라짐, 나오는 문 위치는 멀어도 받아 줌
    a.send(pos(0.5, 29.5, { in: true }));
    expect(await b.next((f) => f.type === "pleave")).toEqual({ type: "pleave", sid: sa });
    await sleep(150);
    a.send(pos(-20, 10));
    expect(await b.next((f) => f.type === "pjoin")).toMatchObject({ p: { sid: sa, x: -20, z: 10 } });
    a.close();
    b.close();
  });

  it("계속 새 자리에서 보내면(지도 이동) 1초쯤 뒤 그 자리로 다시 나타난다", async () => {
    const { a, b, sa } = await two();
    a.send(pos(0, 30));
    await b.next((f) => f.type === "pjoin");
    for (let i = 0; i < 7; i++) {
      a.send(pos(-30, -30));
      await sleep(110);
    }
    expect(b.frames.filter((f) => f.type === "pleave")).toEqual([]);
    expect(movesOf(b.frames, sa)).toEqual([]);
    a.send(pos(-30, -30));
    expect(await b.next((f) => f.type === "pleave")).toEqual({ type: "pleave", sid: sa });
    expect(await b.next((f) => f.type === "pjoin")).toMatchObject({ p: { sid: sa, x: -30, z: -30 } });
    a.close();
    b.close();
  });

  it("나가기나 연결이 끊기면 그 아바타를 바로 지우고, 다시 들어오면 스냅샷으로 복구된다", async () => {
    const { r, a, b, sa, sb } = await two();
    a.send(pos(0, 30));
    b.send(pos(3, 30));
    await b.next((f) => f.type === "pjoin");
    await a.next((f) => f.type === "pjoin");
    a.send({ type: "leave" });
    expect(await b.next((f) => f.type === "pleave")).toEqual({ type: "pleave", sid: sa });
    b.close();
    expect(await a.next((f) => f.type === "pleave")).toEqual({ type: "pleave", sid: sb });
    // 다시 연결한 b는 새 연결 ID로 들어오고, 스냅샷에는 아무도 없다(a는 나갔음)
    const b2 = await connect(r);
    const w = await join(b2, "민지", "KR");
    expect(w).toMatchObject({ type: "welcome", people: [] });
    a.send(pos(0.4, 30));
    const pj = await b2.next((f) => f.type === "pjoin");
    expect(pj).toMatchObject({ p: { sid: sa, nick: "Alex" } });
    a.close();
    b2.close();
  });

  it("위치는 1초에 10번까지만 받는다", async () => {
    const { a, b, sa } = await two();
    for (let i = 1; i <= 15; i++) a.send(pos(i * 0.1, 30));
    await b.next((f) => f.type === "pjoin");
    await sleep(350);
    const xs = movesOf(b.frames, sa).map((m) => m[1]);
    expect(Math.max(...xs)).toBeCloseTo(1.0, 5); // 11번째(1.1m)부터 버림
    // 1초가 지나면 다시 받는다
    await sleep(800);
    a.send(pos(1.3, 30));
    const mv = await b.next((f) => f.type === "moves" && f.l.some((m) => m[1] > 1.2));
    expect(movesOf([mv], sa)[0][1]).toBeCloseTo(1.3, 5);
    a.close();
    b.close();
  });

  it("입장 전 위치는 무시하고, 채팅 메시지에는 보낸 연결 ID가 붙는다", async () => {
    const r = room();
    const x = await connect(r);
    x.send(pos(0, 30));
    const { a, b, sa } = await two(r);
    await sleep(200);
    expect(b.frames.some((f) => f.type === "pjoin")).toBe(false);
    a.send({ type: "say", text: "안녕하세요" });
    expect(await b.next((f) => f.type === "msg")).toMatchObject({ type: "msg", m: { text: "안녕하세요", sid: sa } });
    for (const c of [a, b, x]) c.close();
  });

  it("움직인 사람이 40명을 넘으면 받는 사람 근처 40명만 보낸다", async () => {
    const r = room();
    const watcher = await connect(r);
    watcher.send({ type: "watch" });
    await watcher.next((f) => f.type === "hello");
    watcher.send({ type: "view", x: -40, z: 0 });
    const conns = [];
    for (let i = 0; i < 46; i++) {
      const c = await connect(r);
      await join(c, `w${i}`, "KR");
      conns.push(c);
    }
    // 첫 위치(나타남) → 두 번째 위치(움직임)를 거의 동시에
    conns.forEach((c, i) => c.send(pos(-40 + i * 1.5, 0)));
    await sleep(250);
    conns.forEach((c, i) => c.send(pos(-40 + i * 1.5, 0.4)));
    const mv = await watcher.next((f) => f.type === "moves" && f.l.length > 1, 3000);
    if (mv.type !== "moves") throw new Error();
    expect(mv.l.length).toBe(40);
    // 서쪽 끝을 보고 있으므로 x가 작은 쪽 40명
    expect(Math.max(...mv.l.map((m) => m[1]))).toBeLessThan(-40 + 41 * 1.5);
    for (const c of [...conns, watcher]) c.close();
  });
});
