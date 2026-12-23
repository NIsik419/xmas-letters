import type { Collider, Vec2 } from "./collision";

/**
 * 걸어 다니는 마을의 배치(순수 데이터). 단위는 미터, +z가 남쪽(시작 지점 쪽), 광장 중심이 원점.
 * 건물 rot은 정면(+z 로컬)이 길을 보도록 정한 y축 회전.
 */

/** 걸을 수 있는 원 반지름. 기찻길(47.5)은 바깥이라 기차와 부딪히지 않음 */
export const BOUNDARY = 45.5;
export const SPAWN: Vec2 & { yaw: number } = { x: 0, z: 42, yaw: Math.PI }; // 북쪽(광장)을 봄
export const PLAZA_R = 12;
export const TREE = { x: 0, z: 0, r: 3.1 };

export type RoofKind = "gable" | "hip" | "gambrel" | "saltbox" | "flat" | "stepped" | "dome" | "turret" | "mansard";

export type BuildingSpec = {
  id: string;
  /** SHOPS의 id(가게) 또는 "post" */
  shop?: string;
  x: number;
  z: number;
  rot: number;
  w: number;
  d: number;
  h: number;
  floors: number;
  roof: RoofKind;
  wall: string;
  roofColor: string;
  trim: string;
  /** 문 위치: 정면 기준 -1 왼쪽, 0 가운데, 1 오른쪽 */
  door: -1 | 0 | 1;
  awning?: [string, string];
  display?: boolean;
  bay?: boolean;
  balcony?: boolean;
  chimney?: -1 | 1 | 0;
  interior?: boolean;
};

const E = Math.PI / 2;

export const BUILDINGS: BuildingSpec[] = [
  { id: "post", shop: "post", x: 0, z: -27, rot: 0, w: 13, d: 9, h: 6.5, floors: 2, roof: "mansard", wall: "#efd9b8", roofColor: "#a33a34", trim: "#fff6e5", door: 0, chimney: 1, interior: true, display: true },
  // 큰길(남북) 양쪽
  { id: "toys", shop: "toys", x: -10, z: 30, rot: E, w: 7, d: 6, h: 4.2, floors: 1, roof: "gable", wall: "#f3e1c4", roofColor: "#c33f3f", trim: "#ffffff", door: 0, awning: ["#c33f3f", "#fff6e5"], display: true, chimney: -1 },
  { id: "bakery", shop: "bakery", x: 10, z: 30, rot: -E, w: 7.5, d: 6.5, h: 4.4, floors: 1, roof: "gambrel", wall: "#fff0dc", roofColor: "#a8673a", trim: "#fff6e5", door: -1, awning: ["#c77b3f", "#fff3dd"], display: true, chimney: 1, interior: true },
  { id: "flowers", shop: "flowers", x: -10.5, z: 19, rot: E, w: 6.5, d: 6, h: 5.6, floors: 2, roof: "saltbox", wall: "#f6efe6", roofColor: "#2e7d57", trim: "#e9f4ee", door: 1, awning: ["#2e7d57", "#f6efe6"], bay: true, chimney: 1 },
  { id: "books", shop: "books", x: 10.5, z: 19, rot: -E, w: 6.5, d: 6, h: 6.6, floors: 2, roof: "stepped", wall: "#efe8dc", roofColor: "#4058b8", trim: "#ffffff", door: 0, display: true, balcony: true },
  // 광장 북쪽 양옆
  { id: "knit", shop: "knit", x: -17, z: -11, rot: 0.75, w: 7, d: 6, h: 4.6, floors: 1, roof: "hip", wall: "#f7e7ee", roofColor: "#a8406e", trim: "#fff6fa", door: 0, awning: ["#b04a7a", "#fff6fa"], display: true, chimney: -1 },
  { id: "tea", shop: "tea", x: 17, z: -11, rot: -0.75, w: 6, d: 6, h: 5.2, floors: 1, roof: "dome", wall: "#f4e6d2", roofColor: "#6b4a2f", trim: "#fff6e5", door: 0, awning: ["#7a4f2f", "#f4e6d2"], display: true },
  // 동쪽 길
  { id: "candy", shop: "candy", x: 31, z: -7.5, rot: 0, w: 7, d: 6, h: 5.4, floors: 1, roof: "turret", wall: "#fde3ec", roofColor: "#e0577a", trim: "#ffffff", door: 1, awning: ["#e0577a", "#ffffff"], display: true, chimney: -1 },
  { id: "music", shop: "music", x: 31, z: 7.5, rot: Math.PI, w: 6.5, d: 6, h: 6.2, floors: 2, roof: "gable", wall: "#e5ecf7", roofColor: "#3b5a8f", trim: "#ffffff", door: -1, bay: true, balcony: true, chimney: 1 },
  // 서쪽 길
  { id: "lanterns", shop: "lanterns", x: -27.5, z: -8, rot: 0, w: 7, d: 6, h: 5, floors: 1, roof: "hip", wall: "#fff3d6", roofColor: "#b5892b", trim: "#fffaf0", door: -1, awning: ["#c99a2e", "#fff3d6"], display: true, chimney: 1 },
];

export type StallSpec = { x: number; z: number; rot: number; color: string };
export const STALLS: StallSpec[] = [
  { x: -8.4, z: 6.5, rot: 2.25, color: "#c33f3f" },
  { x: 8.4, z: 6.5, rot: -2.25, color: "#2e7d57" },
  { x: -9.2, z: -4.8, rot: 1.0, color: "#b5892b" },
  { x: 9.2, z: -4.8, rot: -1.0, color: "#4058b8" },
];

/** 길: 중심선 선분 목록(폭 포함). 땅 색칠과 가로등 배치에 씀 */
export type Road = { a: Vec2; b: Vec2; w: number };
export const ROADS: Road[] = [
  { a: { x: 0, z: 48 }, b: { x: 0, z: 10 }, w: 7 },
  { a: { x: 10, z: 0 }, b: { x: 46, z: 0 }, w: 6 },
  { a: { x: -10, z: 0 }, b: { x: -46, z: 0 }, w: 6 },
  { a: { x: 0, z: -10 }, b: { x: 0, z: -22 }, w: 7 },
];

/** 얼어붙은 개울(남북)과 연못, 개울을 건너는 다리 */
export const CREEK = { x: -36, z0: -40, z1: 14, w: 4 };
export const POND = { x: -34, z: 22, r: 8 };
export const BRIDGE = { x: CREEK.x, z: 0, len: 8, w: 4.2 };

export const CAROUSEL = { x: 24, z: 22, r: 5 };
export const SANTA_SPOT = { x: 5.5, z: 7.5 };
export const SLEIGH = { x: 7.5, z: 10.5, rot: -0.6 };
export const TRAIN_R = 47.5;

export const LAMPS: Vec2[] = (() => {
  const out: Vec2[] = [];
  for (let z = 14; z <= 44; z += 9) out.push({ x: -4.4, z }, { x: 4.4, z });
  for (let x = 14; x <= 44; x += 9) out.push({ x, z: -3.9 }, { x, z: 3.9 });
  for (let x = -14; x >= -44; x -= 9) if (Math.abs(x - CREEK.x) > 4) out.push({ x, z: -3.9 }, { x, z: 3.9 });
  // 광장 둘레
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    out.push({ x: Math.sin(a) * (PLAZA_R + 0.6), z: Math.cos(a) * (PLAZA_R + 0.6) });
  }
  return out.filter((p) => !(Math.abs(p.x) < 4 && p.z > 9 && p.z < 13));
})();

export const BENCHES: Array<Vec2 & { rot: number }> = [
  { x: -5.8, z: -7.6, rot: 0.65 },
  { x: 5.8, z: -7.6, rot: -0.65 },
  { x: -6.8, z: 0.2, rot: Math.PI / 2 },
  { x: 20, z: 15.5, rot: Math.PI },
  { x: -27, z: 14, rot: -E },
];

export const SNOWMEN: Array<Vec2 & { s: number }> = [
  { x: -6, z: 36, s: 1.1 },
  { x: 16, z: 26, s: 0.9 },
  { x: -18, z: 4.5, s: 1.0 },
  { x: 40, z: -6, s: 1.2 },
  { x: -42, z: -8, s: 1.0 },
  { x: 6.5, z: -17, s: 0.8 },
];

/** 상호작용 지점(건물 문 앞, 트리, 산타) */
export type InteractKind = "shop" | "post" | "tree" | "santa" | "exit";
export type Interactable = { id: string; kind: InteractKind; shop?: string; x: number; z: number; r: number };

export function doorPoint(b: BuildingSpec, out = 1.4): Vec2 {
  return { x: b.x + Math.sin(b.rot) * (b.d / 2 + out), z: b.z + Math.cos(b.rot) * (b.d / 2 + out) };
}

export const INTERACTABLES: Interactable[] = [
  ...BUILDINGS.map((b) => ({ id: b.id, kind: (b.id === "post" ? "post" : "shop") as InteractKind, shop: b.shop, ...doorPoint(b, 1.6), r: 3.2 })),
  { id: "tree", kind: "tree", x: 0, z: 4.6, r: 3.4 },
  { id: "santa", kind: "santa", x: SANTA_SPOT.x - 0.6, z: SANTA_SPOT.z + 1.4, r: 3 },
];

/** 스탬프 지점 */
export const STAMPS: Array<Vec2 & { id: string }> = [
  { id: "gate", x: 3.2, z: 38.5 },
  { id: "post", x: -5.5, z: -19 },
  { id: "bridge", x: CREEK.x - 5.5, z: 2.6 },
  { id: "carousel", x: 24, z: 15.5 },
  { id: "east", x: 42, z: 2.4 },
  { id: "tree", x: 0, z: -5.2 },
];

/** 마을 사람들이 도는 길(닫힌 경로) */
export const WALK_LOOPS: Vec2[][] = [
  [{ x: -2, z: 40 }, { x: -2, z: 14 }, { x: -9, z: 9 }, { x: -12, z: 0 }, { x: -2, z: 14 }],
  [{ x: 2, z: 14 }, { x: 9, z: 9 }, { x: 13, z: 1 }, { x: 40, z: 1.5 }, { x: 13, z: -1.5 }, { x: 9, z: 9 }],
  [{ x: -13, z: -1.5 }, { x: -44, z: -1.5 }, { x: -44, z: 1.5 }, { x: -13, z: 1.5 }],
  [{ x: 2, z: -12 }, { x: 2, z: -20 }, { x: -2, z: -20 }, { x: -2, z: -12 }, { x: -9, z: -8 }, { x: 9, z: -8 }],
];

/** 결정적 의사난수 */
export function rand(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function distToSegment(p: Vec2, a: Vec2, b: Vec2) {
  const abx = b.x - a.x;
  const abz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.z - a.z) * abz) / (abx * abx + abz * abz || 1)));
  return Math.hypot(p.x - (a.x + abx * t), p.z - (a.z + abz * t));
}

export function onRoad(p: Vec2, pad = 0) {
  if (Math.hypot(p.x, p.z) < PLAZA_R + pad) return true;
  return ROADS.some((r) => distToSegment(p, r.a, r.b) < r.w / 2 + pad);
}

/** 모든 장애물(충돌체) */
export function buildColliders(): Collider[] {
  const out: Collider[] = [];
  for (const b of BUILDINGS) out.push({ kind: "box", x: b.x, z: b.z, hw: b.w / 2 + 0.1, hd: b.d / 2 + 0.1, rot: b.rot });
  for (const s of STALLS) out.push({ kind: "box", x: s.x, z: s.z, hw: 1.6, hd: 1.0, rot: s.rot });
  out.push({ kind: "circle", x: TREE.x, z: TREE.z, r: TREE.r });
  for (const l of LAMPS) out.push({ kind: "circle", x: l.x, z: l.z, r: 0.25 });
  for (const b of BENCHES) out.push({ kind: "box", x: b.x, z: b.z, hw: 1.1, hd: 0.4, rot: b.rot });
  for (const s of SNOWMEN) out.push({ kind: "circle", x: s.x, z: s.z, r: 0.75 * s.s });
  out.push({ kind: "circle", x: CAROUSEL.x, z: CAROUSEL.z, r: CAROUSEL.r + 0.3 });
  out.push({ kind: "circle", x: POND.x, z: POND.z, r: POND.r });
  out.push({ kind: "box", x: SLEIGH.x, z: SLEIGH.z, hw: 1.0, hd: 1.8, rot: SLEIGH.rot });
  // 개울: 다리 부분만 비우고 두 토막
  const north = { z0: CREEK.z0, z1: BRIDGE.z - BRIDGE.w / 2 };
  const south = { z0: BRIDGE.z + BRIDGE.w / 2, z1: CREEK.z1 };
  for (const seg of [north, south]) {
    out.push({ kind: "box", x: CREEK.x, z: (seg.z0 + seg.z1) / 2, hw: CREEK.w / 2, hd: (seg.z1 - seg.z0) / 2, rot: 0 });
  }
  // 다리 난간(다리 위로만 지나가게)
  for (const side of [-1, 1]) {
    out.push({ kind: "box", x: CREEK.x, z: BRIDGE.z + side * (BRIDGE.w / 2 + 0.05), hw: BRIDGE.len / 2 - 1.2, hd: 0.12, rot: 0 });
  }
  return out;
}

/** 떠다니는 수집품 위치(길 위, 장애물 밖) */
export function collectiblePositions(colliders: Collider[], count = 24): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; out.length < count && i < 2000; i++) {
    const a = rand(i * 7 + 1) * Math.PI * 2;
    const d = 5 + rand(i * 7 + 2) * (BOUNDARY - 8);
    const p = { x: Math.sin(a) * d, z: Math.cos(a) * d };
    if (!onRoad(p, 2)) continue;
    if (out.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 6)) continue;
    let ok = true;
    for (const c of colliders) {
      const reach = c.kind === "circle" ? c.r : Math.hypot(c.hw, c.hd);
      if (Math.hypot(p.x - c.x, p.z - c.z) < reach + 1.2) {
        ok = false;
        break;
      }
    }
    if (ok) out.push(p);
  }
  return out;
}
