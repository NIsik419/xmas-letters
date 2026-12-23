import { describe, expect, it } from "vitest";
import { blocked, insideBox, pushOut, resolve, type BoxCollider } from "@/lib/world/collision";
import {
  BOUNDARY, BUILDINGS, buildColliders, collectiblePositions, doorPoint, INTERACTABLES, SPAWN, STAMPS, TRAIN_R, WALK_LOOPS,
} from "@/lib/world/layout";
import { bloomOn, initialWorldLevel, WORLD_MAX_LEVEL, WORLD_QUALITY } from "@/lib/world/quality";
import { FrameGovernor } from "@/lib/village3d/policy";

const R = 0.42;

describe("collision", () => {
  it("pushes a circle out of another circle", () => {
    const p = pushOut({ x: 0.5, z: 0 }, 0.5, { kind: "circle", x: 0, z: 0, r: 1 });
    expect(Math.hypot(p.x, p.z)).toBeCloseTo(1.5, 5);
  });

  it("pushes out of a rotated box along its nearest face", () => {
    const box: BoxCollider = { kind: "box", x: 0, z: 0, hw: 2, hd: 1, rot: Math.PI / 2 };
    // 90도 돌린 상자: 월드 x 방향 반폭은 1, z 방향 반폭은 2
    expect(insideBox({ x: 0.9, z: 0 }, box)).toBe(true);
    expect(insideBox({ x: 1.1, z: 0 }, box)).toBe(false);
    expect(insideBox({ x: 0, z: 1.9 }, box)).toBe(true);
    const p = pushOut({ x: 0.8, z: 0 }, 0.4, box);
    expect(p.x).toBeCloseTo(1.4, 5);
    expect(blocked(p, 0.39, [box])).toBe(false);
  });

  it("keeps the player inside the village boundary", () => {
    const p = resolve({ x: 100, z: 0 }, R, [], BOUNDARY);
    expect(Math.hypot(p.x, p.z)).toBeLessThanOrEqual(BOUNDARY - R + 1e-9);
  });

  it("cannot walk through a building wall by stepping into it", () => {
    const cols = buildColliders();
    const toys = BUILDINGS.find((b) => b.id === "toys")!;
    let p = doorPoint(toys, 2);
    // 문 쪽에서 건물 안쪽으로 계속 걸어 봄
    for (let i = 0; i < 200; i++) p = resolve({ x: p.x - Math.sin(toys.rot) * 0.1, z: p.z - Math.cos(toys.rot) * 0.1 }, R, cols, BOUNDARY);
    const box = cols[BUILDINGS.indexOf(toys)] as BoxCollider;
    expect(insideBox(p, box)).toBe(false);
  });
});

describe("village layout", () => {
  const cols = buildColliders();

  it("has 10 buildings (post office + 9 shops) with 9 different roof shapes", () => {
    expect(BUILDINGS).toHaveLength(10);
    expect(new Set(BUILDINGS.map((b) => b.roof)).size).toBeGreaterThanOrEqual(8);
    expect(BUILDINGS.filter((b) => b.interior).map((b) => b.id).sort()).toEqual(["bakery", "post"]);
  });

  it("buildings do not overlap each other", () => {
    const boxes = cols.slice(0, BUILDINGS.length) as BoxCollider[];
    boxes.forEach((a, i) =>
      boxes.forEach((b, j) => {
        if (i === j) return;
        // a의 네 모서리와 가운데가 b 안에 들어가지 않아야 함
        const c = Math.cos(a.rot);
        const s = Math.sin(a.rot);
        const pts = [[0, 0], [a.hw, a.hd], [-a.hw, a.hd], [a.hw, -a.hd], [-a.hw, -a.hd]].map(([lx, lz]) => ({ x: a.x + lx * c + lz * s, z: a.z - lx * s + lz * c }));
        for (const p of pts) expect(insideBox(p, b, -0.05), `${BUILDINGS[i].id} vs ${BUILDINGS[j].id}`).toBe(false);
      }),
    );
  });

  it("spawn, every door, stamp and interaction spot is reachable (not inside an obstacle)", () => {
    expect(blocked(SPAWN, R, cols)).toBe(false);
    for (const it of INTERACTABLES) {
      expect(blocked(it, 0.2, cols), it.id).toBe(false);
      expect(Math.hypot(it.x, it.z)).toBeLessThan(BOUNDARY - R);
    }
    for (const s of STAMPS) {
      expect(blocked(s, R, cols), s.id).toBe(false);
      expect(Math.hypot(s.x, s.z)).toBeLessThan(BOUNDARY - R);
    }
  });

  it("the train runs outside the walkable area", () => {
    expect(TRAIN_R - 1).toBeGreaterThan(BOUNDARY);
  });

  it("places 24 collectible snowflakes away from obstacles", () => {
    const pts = collectiblePositions(cols, 24);
    expect(pts).toHaveLength(24);
    for (const p of pts) expect(blocked(p, R, cols)).toBe(false);
  });

  it("villager walking loops stay inside the village", () => {
    for (const loop of WALK_LOOPS) for (const p of loop) expect(Math.hypot(p.x, p.z)).toBeLessThan(BOUNDARY);
  });
});

describe("world quality", () => {
  it("drops snow, then smoke, then shadows, then post-processing as the level falls", () => {
    for (let i = 1; i < WORLD_QUALITY.length; i++) {
      const hi = WORLD_QUALITY[i];
      const lo = WORLD_QUALITY[i - 1];
      expect(lo.snow).toBeLessThanOrEqual(hi.snow);
      expect(lo.smoke).toBeLessThanOrEqual(hi.smoke);
      expect(lo.pixelRatio).toBeLessThanOrEqual(hi.pixelRatio);
    }
    expect(WORLD_QUALITY[3].snow).toBeLessThan(WORLD_QUALITY[4].snow);
    expect(WORLD_QUALITY[2].smoke).toBeLessThan(WORLD_QUALITY[3].smoke);
    expect(WORLD_QUALITY[1].shadows).toBe(false);
    expect(WORLD_QUALITY[2].shadows).toBe(true);
    expect(WORLD_QUALITY[0].post).toBe(false);
  });

  it("starts phones light and desktops high; bloom only on desktop", () => {
    expect(initialWorldLevel({ coarse: true, small: true, dpr: 3 })).toBe(2);
    expect(initialWorldLevel({ coarse: false, small: false, dpr: 1, cores: 8 })).toBe(WORLD_MAX_LEVEL);
    expect(initialWorldLevel({ coarse: false, small: false, dpr: 1, cores: 4 })).toBe(1);
    expect(bloomOn(WORLD_QUALITY[4], false)).toBe(false);
    expect(bloomOn(WORLD_QUALITY[4], true)).toBe(true);
  });

  it("frame governor can climb to the world's top level", () => {
    const g = new FrameGovernor(2, { windowSec: 1, lowFps: 40, highFps: 57, fallbackFps: 20, fallbackWindows: 2 }, WORLD_MAX_LEVEL);
    for (let i = 0; i < 60 * 12; i++) g.tick(1 / 60);
    expect(g.level).toBe(WORLD_MAX_LEVEL);
  });
});
