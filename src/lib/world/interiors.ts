import * as THREE from "three";
import type { Collider, Vec2 } from "./collision";
import { Batch, G, matrixOf } from "./geo";
import type { Interactable } from "./layout";

/**
 * 실내 두 곳(우체국, 빵집). 바깥 마을과 겹치지 않게 멀리 떨어진 자리에 짓고,
 * 문을 지나면 화면을 잠깐 어둡게 한 뒤 그 자리로 옮깁니다.
 */

export type Room = {
  id: "post" | "bakery";
  origin: Vec2;
  /** 방 안쪽 반폭·반깊이 */
  hw: number;
  hd: number;
  height: number;
  spawn: Vec2 & { yaw: number };
  colliders: Collider[];
  interactables: Interactable[];
  lights: THREE.Vector3[];
  glowPoints: THREE.Vector3[];
};

const WOOD = "#8a5a3c";
const WOOD_D = "#6b4329";
const CREAM = "#fff6e5";

function room(S: Batch, L: Batch, o: Vec2, hw: number, hd: number, h: number, wall: string, floor: string, trim: string) {
  const M = matrixOf(o.x, 0, o.z, 0);
  const t = 0.3;
  // 바닥(나무판 줄무늬)
  const planks = Math.round((hw * 2) / 0.9);
  for (let i = 0; i < planks; i++) {
    const x = -hw + (i + 0.5) * ((hw * 2) / planks);
    S.put(G.box, i % 2 ? floor : new THREE.Color(floor).multiplyScalar(0.9).getStyle(), [x, -0.05, 0], [0, 0, 0], [(hw * 2) / planks, 0.1, hd * 2], M);
  }
  S.put(G.box, "#efe6d6", [0, h + 0.1, 0], [0, 0, 0], [hw * 2 + 0.6, 0.2, hd * 2 + 0.6], M); // 천장
  for (let i = -2; i <= 2; i++) S.put(G.box, WOOD_D, [0, h - 0.1, (i * hd) / 2.6], [0, 0, 0], [hw * 2, 0.22, 0.3], M); // 들보
  // 벽 4면(아래 판벽 + 위 벽지)
  const walls: Array<[number, number, number, number]> = [
    [0, -hd - t / 2, hw * 2 + t * 2, t],
    [0, hd + t / 2, hw * 2 + t * 2, t],
    [-hw - t / 2, 0, t, hd * 2],
    [hw + t / 2, 0, t, hd * 2],
  ];
  for (const [x, z, w, d] of walls) {
    S.put(G.box, wall, [x, h / 2, z], [0, 0, 0], [w, h, d], M);
    const inX = x === 0 ? 0 : -Math.sign(x) * 0.04;
    const inZ = z === 0 ? 0 : -Math.sign(z) * 0.04;
    S.put(G.box, WOOD, [x + inX, 0.6, z + inZ], [0, 0, 0], [w, 1.2, d], M);
    S.put(G.box, trim, [x + inX * 2, 1.22, z + inZ * 2], [0, 0, 0], [w, 0.08, d], M);
  }
  // 창문(밤 하늘 + 눈)
  const win = (x: number, z: number, ry: number) => {
    const W = matrixOf(o.x + x, 0, o.z + z, ry);
    S.put(G.box, trim, [0, 2.4, 0], [0, 0, 0], [1.7, 1.9, 0.12], W);
    L.put(G.box, "#2b3d7a", [0, 2.4, 0.04], [0, 0, 0], [1.4, 1.6, 0.06], W);
    L.put(G.box, "#c9d6ff", [0, 1.75, 0.06], [0, 0, 0], [1.4, 0.18, 0.04], W);
    S.put(G.box, trim, [0, 2.4, 0.08], [0, 0, 0], [0.08, 1.6, 0.04], W);
    S.put(G.box, trim, [0, 2.4, 0.08], [0, 0, 0], [1.4, 0.08, 0.04], W);
  };
  return { M, win };
}

function exitDoor(S: Batch, L: Batch, o: Vec2, hd: number, M: THREE.Matrix4) {
  S.put(G.box, "#7a2f2f", [0, 1.2, hd - 0.05], [0, 0, 0], [1.6, 2.4, 0.12], M);
  S.put(G.box, CREAM, [0, 2.5, hd - 0.05], [0, 0, 0], [1.9, 0.16, 0.14], M);
  S.put(G.sphereLo, "#ffd27a", [0.55, 1.15, hd - 0.15], [0, 0, 0], [0.12, 0.12, 0.12], M);
  L.put(G.box, "#ffd99a", [0, 2.15, hd - 0.13], [0, 0, 0], [1.2, 0.35, 0.04], M);
  S.put(G.box, "#c33f3f", [0, 0.01, hd - 1.0], [0, 0, 0], [2.2, 0.03, 1.4], M); // 매트
  void o;
}

/** 우체국 실내: 창구, 분류 선반, 소포 더미, 벽난로, 작은 트리 */
export function buildPostInterior(S: Batch, L: Batch): Room {
  const o = { x: 300, z: 0 };
  const hw = 7;
  const hd = 5;
  const h = 4.6;
  const { M, win } = room(S, L, o, hw, hd, h, "#f0dcc0", "#a8744c", CREAM);
  win(-hw + 0.05, -1.5, Math.PI / 2);
  win(-hw + 0.05, 2.0, Math.PI / 2);
  win(hw - 0.05, 2.0, -Math.PI / 2);
  exitDoor(S, L, o, hd, M);
  const glowPoints: THREE.Vector3[] = [];
  const w = (x: number, y: number, z: number) => new THREE.Vector3(o.x + x, y, o.z + z);

  // 창구(긴 책상) + 유리 칸막이
  S.put(G.box, WOOD, [0, 0.55, -1.6], [0, 0, 0], [7, 1.1, 1.1], M);
  S.put(G.box, "#5b3a26", [0, 1.13, -1.6], [0, 0, 0], [7.3, 0.08, 1.3], M);
  for (let i = -3; i <= 3; i++) S.put(G.box, WOOD_D, [i * 1.15, 1.7, -2.05], [0, 0, 0], [0.08, 1.1, 0.08], M);
  S.put(G.box, WOOD_D, [0, 2.25, -2.05], [0, 0, 0], [7, 0.1, 0.1], M);
  // 책상 위: 저울, 도장, 편지 더미, 탁상등
  S.put(G.cyl8, "#c9a84c", [-2.2, 1.25, -1.5], [0, 0, 0], [0.6, 0.1, 0.6], M);
  S.put(G.box, "#c9a84c", [-2.2, 1.45, -1.5], [0, 0, 0], [0.08, 0.4, 0.08], M);
  S.put(G.cyl8, "#c9a84c", [-2.2, 1.66, -1.5], [0, 0, 0], [0.7, 0.04, 0.7], M);
  for (let i = 0; i < 6; i++) S.put(G.box, i % 2 ? CREAM : "#e8ddff", [0.5 + (i % 3) * 0.12, 1.2 + i * 0.03, -1.45], [0, i * 0.3, 0], [0.5, 0.025, 0.35], M);
  S.put(G.cyl8, "#c33f3f", [1.6, 1.3, -1.4], [0, 0, 0], [0.18, 0.22, 0.18], M);
  S.put(G.cyl8, "#2b2f45", [2.6, 1.2, -1.6], [0, 0, 0], [0.3, 0.06, 0.3], M);
  S.put(G.cyl6, "#2b2f45", [2.6, 1.5, -1.6], [0, 0, 0], [0.05, 0.6, 0.05], M);
  S.put(G.cone8, "#2e7d57", [2.6, 1.85, -1.6], [Math.PI, 0, 0], [0.45, 0.3, 0.45], M);
  L.put(G.sphereLo, "#ffe2a0", [2.6, 1.72, -1.6], [0, 0, 0], [0.18, 0.12, 0.18], M);
  glowPoints.push(w(2.6, 1.7, -1.6));
  // 분류 선반(뒷벽 칸칸이 편지)
  for (let col = 0; col < 8; col++) {
    for (let row = 0; row < 4; row++) {
      const x = -4.2 + col * 1.2;
      const y = 1.4 + row * 0.62;
      S.put(G.box, WOOD_D, [x, y, -hd + 0.4], [0, 0, 0], [1.15, 0.06, 0.7], M);
      if ((col + row) % 3 !== 0) S.put(G.box, ["#fff6e5", "#e8ddff", "#ffe1d6", "#dff3e6"][(col * 3 + row) % 4], [x + 0.1, y + 0.18, -hd + 0.35], [0.1, 0, 0.05], [0.7, 0.3, 0.05], M);
    }
    S.put(G.box, WOOD_D, [-4.8 + col * 1.2, 2.3, -hd + 0.4], [0, 0, 0], [0.06, 2.6, 0.7], M);
  }
  // 소포 더미와 우편 자루
  const parcels: Array<[number, number, number, string, number]> = [
    [5.2, 0.35, -3.6, "#c9a06a", 0.7], [5.9, 0.3, -3.2, "#b98a55", 0.6], [5.4, 0.95, -3.4, "#d9b67f", 0.5], [6.1, 0.8, -3.6, "#c33f3f", 0.4],
    [-5.6, 0.3, 3.2, "#c9a06a", 0.6], [-6.1, 0.75, 3.4, "#4058b8", 0.35],
  ];
  for (const [x, y, z, c, s] of parcels) {
    S.put(G.box, c, [x, y, z], [0, x * 0.7, 0], [s * 1.3, s, s], M);
    S.put(G.box, "#7a2f2f", [x, y, z], [0, x * 0.7, 0], [s * 1.32, s * 1.02, 0.07], M);
  }
  S.put(G.sphere, "#8a6a4a", [4.8, 0.6, 3.6], [0, 0, 0], [1.2, 1.3, 1.0], M);
  S.put(G.cyl8, "#6b4a2f", [4.8, 1.3, 3.6], [0, 0, 0], [0.5, 0.3, 0.5], M);
  for (let i = 0; i < 5; i++) S.put(G.box, CREAM, [4.6 + i * 0.1, 1.4 + i * 0.04, 3.5], [0.3, i, 0.2], [0.45, 0.02, 0.3], M);
  // 벽난로(오른쪽 벽)
  const F = matrixOf(o.x + hw - 0.4, 0, o.z - 1.8, -Math.PI / 2);
  S.put(G.box, "#a8574a", [0, 1.1, 0], [0, 0, 0], [2.6, 2.2, 0.8], F);
  S.put(G.box, "#2a1a16", [0, 0.7, 0.2], [0, 0, 0], [1.4, 1.1, 0.5], F);
  S.put(G.box, CREAM, [0, 2.28, 0.1], [0, 0, 0], [2.9, 0.16, 1.0], F);
  S.put(G.box, "#a8574a", [0, 3.4, -0.1], [0, 0, 0], [1.6, 2.2, 0.6], F);
  L.put(G.cone6, "#ffb04a", [0, 0.6, 0.3], [0, 0, 0], [0.8, 0.7, 0.4], F);
  L.put(G.cone6, "#ffe08a", [0, 0.5, 0.35], [0, 0, 0], [0.45, 0.45, 0.25], F);
  for (const sx of [-0.8, 0, 0.8]) S.put(G.box, "#c33f3f", [sx, 2.0, 0.55], [0, 0, 0], [0.32, 0.45, 0.12], F); // 양말
  glowPoints.push(new THREE.Vector3(0, 0.6, 0.4).applyMatrix4(F));
  // 작은 트리 + 선물
  S.put(G.cyl8, "#6b4329", [-5.4, 0.25, -3.4], [0, 0, 0], [0.3, 0.5, 0.3], M);
  for (let i = 0; i < 3; i++) S.put(G.cone8, "#2f8a5e", [-5.4, 0.9 + i * 0.55, -3.4], [0, i, 0], [1.6 - i * 0.4, 0.9, 1.6 - i * 0.4], M);
  L.put(G.sphere, "#ffd572", [-5.4, 2.35, -3.4], [0, 0, 0], [0.22, 0.22, 0.22], M);
  for (let i = 0; i < 10; i++) {
    const a = i * 1.7;
    const y = 0.7 + (i / 10) * 1.4;
    const r = 0.75 - (i / 10) * 0.5;
    L.put(G.sphereLo, ["#ff6b5f", "#ffcf70", "#8fb6ff", "#7fe0a8"][i % 4], [-5.4 + Math.sin(a) * r, y, -3.4 + Math.cos(a) * r], [0, 0, 0], [0.1, 0.1, 0.1], M);
  }
  // 손님 쪽: 의자와 우체통, 러그, 대기 벤치
  S.put(G.cyl12, "#a33a34", [0, 0.02, 1.4], [0, 0, 0], [5, 0.04, 3.2], M);
  S.put(G.cyl12, "#e7c46a", [0, 0.03, 1.4], [0, 0, 0], [4.2, 0.04, 2.5], M);
  S.put(G.box, "#c33f3f", [-2.8, 0.8, 3.8], [0, 0, 0], [0.8, 1.6, 0.7], M);
  S.put(G.cyl8, "#c33f3f", [-2.8, 1.6, 3.8], [Math.PI / 2, 0, 0], [0.8, 0.7, 0.8], M);
  S.put(G.box, "#2b2f45", [-2.8, 1.3, 3.44], [0, 0, 0], [0.5, 0.08, 0.04], M);
  S.put(G.box, WOOD, [3.2, 0.45, 4.2], [0, 0, 0], [2.4, 0.12, 0.6], M);
  S.put(G.box, WOOD, [3.2, 0.8, 4.45], [0, 0, 0], [2.4, 0.6, 0.1], M);
  // 천장 등(유리 갓)
  const lights: THREE.Vector3[] = [];
  for (const [x, z] of [[-3, 0], [3, 0], [0, -2.6]] as Array<[number, number]>) {
    S.put(G.cyl6, "#2b2f45", [x, h - 0.5, z], [0, 0, 0], [0.04, 0.8, 0.04], M);
    S.put(G.cone8, "#2e7d57", [x, h - 1.0, z], [0, 0, 0], [0.9, 0.4, 0.9], M);
    L.put(G.sphere, "#ffe2a0", [x, h - 1.25, z], [0, 0, 0], [0.32, 0.32, 0.32], M);
    glowPoints.push(w(x, h - 1.25, z));
    lights.push(w(x, h - 1.4, z));
  }
  // 갈랜드(천장 둘레 전구)
  for (let i = 0; i < 28; i++) {
    const t = i / 27;
    const x = -hw + 0.3 + t * (hw * 2 - 0.6);
    L.put(G.sphereLo, ["#ffcf70", "#ff6b5f", "#7fe0a8"][i % 3], [x, h - 0.4 - Math.sin(t * Math.PI * 4) * 0.15, -hd + 0.25], [0, 0, 0], [0.1, 0.1, 0.1], M);
  }

  const colliders: Collider[] = [
    { kind: "box", x: o.x, z: o.z - 1.6, hw: 3.7, hd: 0.65, rot: 0 },
    { kind: "box", x: o.x, z: o.z - hd + 0.4, hw: hw, hd: 0.5, rot: 0 },
    { kind: "box", x: o.x + 5.6, z: o.z - 3.4, hw: 1.0, hd: 0.7, rot: 0 },
    { kind: "box", x: o.x + hw - 0.4, z: o.z - 1.8, hw: 0.5, hd: 1.4, rot: 0 },
    { kind: "circle", x: o.x - 5.4, z: o.z - 3.4, r: 0.9 },
    { kind: "circle", x: o.x + 4.8, z: o.z + 3.6, r: 0.7 },
    { kind: "box", x: o.x - 2.8, z: o.z + 3.8, hw: 0.45, hd: 0.4, rot: 0 },
    { kind: "box", x: o.x + 3.2, z: o.z + 4.3, hw: 1.25, hd: 0.35, rot: 0 },
    { kind: "box", x: o.x - 5.8, z: o.z + 3.3, hw: 0.6, hd: 0.5, rot: 0 },
  ];
  const interactables: Interactable[] = [
    { id: "post-desk", kind: "post", x: o.x, z: o.z - 0.4, r: 2.2 },
    { id: "exit", kind: "exit", x: o.x, z: o.z + hd - 0.7, r: 1.3 },
  ];
  return { id: "post", origin: o, hw, hd, height: h, spawn: { x: o.x, z: o.z + hd - 2.4, yaw: Math.PI }, colliders, interactables, lights, glowPoints };
}

/** 빵집 실내: 진열장, 빵 선반, 화덕, 작은 탁자 */
export function buildBakeryInterior(S: Batch, L: Batch): Room {
  const o = { x: 340, z: 0 };
  const hw = 5.5;
  const hd = 4.2;
  const h = 4;
  const { M, win } = room(S, L, o, hw, hd, h, "#fbe6cf", "#b98a55", CREAM);
  win(-hw + 0.05, 0, Math.PI / 2);
  win(hw - 0.05, 1.5, -Math.PI / 2);
  exitDoor(S, L, o, hd, M);
  const glowPoints: THREE.Vector3[] = [];
  const w = (x: number, y: number, z: number) => new THREE.Vector3(o.x + x, y, o.z + z);
  const bread = ["#d9a05b", "#c47a3a", "#e7c08a", "#b5652f", "#f0d3a0"];
  // 유리 진열장
  S.put(G.box, WOOD, [0, 0.5, -1.2], [0, 0, 0], [5, 1, 1.1], M);
  L.put(G.box, "#fff0cf", [0, 1.25, -1.2], [0, 0, 0], [4.8, 0.5, 1.0], M);
  S.put(G.box, "#5b3a26", [0, 1.53, -1.2], [0, 0, 0], [5.1, 0.06, 1.2], M);
  for (let i = 0; i < 12; i++) {
    const x = -2.1 + (i % 6) * 0.84;
    const z = -1.45 + Math.floor(i / 6) * 0.5;
    S.put(i % 3 === 0 ? G.sphere : G.box, bread[i % bread.length], [x, 1.12, z], [0, i, 0], [0.5, 0.2, 0.3], M);
  }
  // 케이크 3단
  S.put(G.cyl12, CREAM, [1.6, 1.75, -1.2], [0, 0, 0], [0.8, 0.4, 0.8], M);
  S.put(G.cyl12, "#f6c1cf", [1.6, 2.05, -1.2], [0, 0, 0], [0.55, 0.25, 0.55], M);
  S.put(G.sphereLo, "#d23a3a", [1.6, 2.25, -1.2], [0, 0, 0], [0.12, 0.12, 0.12], M);
  // 금전 등록기
  S.put(G.box, "#c9a84c", [-1.8, 1.75, -1.2], [-0.3, 0, 0], [0.7, 0.4, 0.5], M);
  // 빵 선반(뒷벽)
  for (let row = 0; row < 3; row++) {
    S.put(G.box, WOOD_D, [-1.5, 1.1 + row * 0.8, -hd + 0.35], [0, 0, 0], [4.6, 0.08, 0.6], M);
    for (let i = 0; i < 7; i++) {
      const c = bread[(i + row) % bread.length];
      S.put(row === 1 ? G.cyl8 : G.sphere, c, [-3.4 + i * 0.62, 1.32 + row * 0.8, -hd + 0.35], [Math.PI / 2, 0, row === 1 ? Math.PI / 2 : 0], [0.42, 0.55, 0.3], M);
    }
  }
  S.put(G.box, WOOD_D, [-3.85, 1.9, -hd + 0.35], [0, 0, 0], [0.08, 2.6, 0.6], M);
  S.put(G.box, WOOD_D, [0.85, 1.9, -hd + 0.35], [0, 0, 0], [0.08, 2.6, 0.6], M);
  // 화덕(벽돌 돔)
  S.put(G.box, "#a8574a", [3.6, 0.6, -3.2], [0, 0, 0], [2.2, 1.2, 1.6], M);
  S.put(G.sphere, "#b8665a", [3.6, 1.6, -3.2], [0, 0, 0], [2.0, 1.6, 1.6], M);
  S.put(G.box, "#2a1a16", [3.6, 1.45, -2.45], [0, 0, 0], [0.9, 0.7, 0.1], M);
  L.put(G.box, "#ff9a3c", [3.6, 1.38, -2.42], [0, 0, 0], [0.7, 0.45, 0.06], M);
  S.put(G.cyl8, "#8a8a9a", [3.6, 3.2, -3.4], [0, 0, 0], [0.4, 1.8, 0.4], M);
  glowPoints.push(w(3.6, 1.4, -2.3));
  // 탁자 두 개 + 의자 + 코코아 잔
  for (const [x, z] of [[-3.2, 2.2], [2.6, 2.4]] as Array<[number, number]>) {
    S.put(G.cyl8, WOOD, [x, 0.75, z], [0, 0, 0], [1.3, 0.08, 1.3], M);
    S.put(G.cyl6, WOOD_D, [x, 0.38, z], [0, 0, 0], [0.12, 0.75, 0.12], M);
    S.put(G.cyl8, "#c33f3f", [x + 0.25, 0.86, z], [0, 0, 0], [0.18, 0.16, 0.18], M);
    S.put(G.cyl8, "#6b4329", [x + 0.25, 0.94, z], [0, 0, 0], [0.15, 0.02, 0.15], M);
    for (const sx of [-1, 1]) {
      S.put(G.box, WOOD, [x + sx * 0.95, 0.45, z], [0, 0, 0], [0.5, 0.08, 0.5], M);
      S.put(G.box, WOOD, [x + sx * 1.18, 0.8, z], [0, 0, 0], [0.06, 0.7, 0.5], M);
    }
  }
  // 천장 등
  const lights: THREE.Vector3[] = [];
  for (const [x, z] of [[-2, 0.4], [2, 0.4]] as Array<[number, number]>) {
    S.put(G.cyl6, "#2b2f45", [x, h - 0.4, z], [0, 0, 0], [0.04, 0.6, 0.04], M);
    S.put(G.cone8, "#c77b3f", [x, h - 0.8, z], [0, 0, 0], [0.8, 0.35, 0.8], M);
    L.put(G.sphere, "#ffe2a0", [x, h - 1.0, z], [0, 0, 0], [0.3, 0.3, 0.3], M);
    glowPoints.push(w(x, h - 1.0, z));
    lights.push(w(x, h - 1.2, z));
  }
  // 갈랜드
  for (let i = 0; i < 20; i++) {
    const t = i / 19;
    L.put(G.sphereLo, ["#ffcf70", "#ff6b5f", "#7fe0a8"][i % 3], [-hw + 0.3 + t * (hw * 2 - 0.6), h - 0.35 - Math.sin(t * Math.PI * 3) * 0.12, -hd + 0.2], [0, 0, 0], [0.09, 0.09, 0.09], M);
  }
  const colliders: Collider[] = [
    { kind: "box", x: o.x, z: o.z - 1.2, hw: 2.6, hd: 0.6, rot: 0 },
    { kind: "box", x: o.x - 1.5, z: o.z - hd + 0.35, hw: 2.4, hd: 0.4, rot: 0 },
    { kind: "box", x: o.x + 3.6, z: o.z - 3.2, hw: 1.2, hd: 0.9, rot: 0 },
    { kind: "circle", x: o.x - 3.2, z: o.z + 2.2, r: 1.2 },
    { kind: "circle", x: o.x + 2.6, z: o.z + 2.4, r: 1.2 },
  ];
  const interactables: Interactable[] = [
    { id: "bakery-counter", kind: "shop", shop: "bakery", x: o.x, z: o.z + 0.1, r: 1.9 },
    { id: "exit", kind: "exit", x: o.x, z: o.z + hd - 0.7, r: 1.3 },
  ];
  return { id: "bakery", origin: o, hw, hd, height: h, spawn: { x: o.x, z: o.z + hd - 2.3, yaw: Math.PI }, colliders, interactables, lights, glowPoints };
}

/** 방 안에서 카메라가 벽 밖으로 나가지 않게 */
export function clampInRoom(r: Room, p: THREE.Vector3, pad = 0.35) {
  p.x = Math.min(r.origin.x + r.hw - pad, Math.max(r.origin.x - r.hw + pad, p.x));
  p.z = Math.min(r.origin.z + r.hd - pad, Math.max(r.origin.z - r.hd + pad, p.z));
  p.y = Math.min(r.height - 0.3, Math.max(0.5, p.y));
  return p;
}
