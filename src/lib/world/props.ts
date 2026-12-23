import * as THREE from "three";
import { Batch, G, matrixOf, prism } from "./geo";
import {
  BENCHES, BOUNDARY, BRIDGE, CAROUSEL, CREEK, LAMPS, PLAZA_R, POND, ROADS, SLEIGH, SNOWMEN, STALLS, TRAIN_R, distToSegment, rand,
} from "./layout";

const SNOW = "#f3f6ff";
const WOOD = "#7a5038";
const IRON = "#2b2f45";

export type PropsOut = {
  bulbs: Array<{ p: THREE.Vector3; color: THREE.Color; tree?: boolean }>;
  glowPoints: THREE.Vector3[];
  /** 광장 트리 오너먼트 자리(20) — 2D 트리 SLOTS 순서와 같은 위·아래 순서 */
  treeSlots: THREE.Vector3[];
  treeStar: THREE.Vector3;
};

// ---------- 땅: 길은 다져진 눈 색, 나머지는 소복한 눈 ----------
export function buildGround(disposables: Array<{ dispose(): void }>) {
  const size = 260;
  const seg = 130;
  const g = new THREE.PlaneGeometry(size, size, seg, seg);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const snow = new THREE.Color("#e9effc");
  const snowShade = new THREE.Color("#d5def5");
  const road = new THREE.Color("#928ca8");
  const roadEdge = new THREE.Color("#c3bfd6");
  const plaza = new THREE.Color("#b3aec4");
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const p = { x, z };
    const r = Math.hypot(x, z);
    let dRoad = Infinity;
    for (const rd of ROADS) dRoad = Math.min(dRoad, distToSegment(p, rd.a, rd.b) - rd.w / 2);
    const dPlaza = r - PLAZA_R;
    const inside = Math.min(dRoad, dPlaza);
    // 바깥은 언덕지게
    let y = 0;
    if (r > BOUNDARY + 8) y = Math.pow((r - BOUNDARY - 8) / 30, 1.6) * 6;
    if (inside > 1.2) y += (rand(i) - 0.5) * 0.18 + Math.min(0.35, (inside - 1.2) * 0.12);
    pos.setY(i, y);
    if (dPlaza < 0) {
      // 광장 바닥: 동심원 무늬
      c.copy(plaza).lerp(road, Math.floor(r / 2.2) % 2 ? 0.0 : 0.35);
    } else if (inside < 0) c.copy(road);
    else if (inside < 1.2) c.copy(roadEdge);
    else c.copy(snow).lerp(snowShade, rand(i * 3) * 0.6);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  disposables.push(g);
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  disposables.push(m);
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  return mesh;
}

// ---------- 광장 큰 트리 ----------
export function buildTree(S: Batch, L: Batch, out: PropsOut) {
  const tiers = [
    { r: 4.6, h: 3.8, y: 3.1 },
    { r: 3.9, h: 3.4, y: 5.3 },
    { r: 3.1, h: 3.0, y: 7.3 },
    { r: 2.3, h: 2.6, y: 9.0 },
    { r: 1.4, h: 2.2, y: 10.5 },
  ];
  S.put(G.cyl8, "#6b4329", [0, 0.9, 0], [0, 0, 0], [1.2, 1.8, 1.2]);
  // 트리 받침(나무 상자 + 선물)
  S.put(G.cyl8, "#8a3a3a", [0, 0.35, 0], [0, 0, 0], [3.2, 0.7, 3.2]);
  S.put(G.cyl8, SNOW, [0, 0.73, 0], [0, 0, 0], [3.3, 0.08, 3.3]);
  tiers.forEach((t, i) => {
    S.put(G.cone8, i % 2 ? "#2b7a54" : "#2f8a5e", [0, t.y, 0], [0, i * 0.4, 0], [t.r * 2, t.h, t.r * 2]);
    // 가지 끝 눈
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + i * 0.4;
      S.put(G.sphereLo, SNOW, [Math.sin(a) * t.r * 0.86, t.y - t.h / 2 + 0.25, Math.cos(a) * t.r * 0.86], [0, a, 0], [0.9, 0.25, 0.5]);
    }
  });
  // 별
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 1.0 : 0.42;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const sg = new THREE.ExtrudeGeometry(star, { depth: 0.25, bevelEnabled: false });
  sg.translate(0, 0, -0.125);
  L.add(sg, "#ffd572", new THREE.Matrix4().makeTranslation(0, 12.5, 0));
  out.treeStar = new THREE.Vector3(0, 12.5, 0);
  // 전구(나선)
  const cols = ["#ffcf70", "#ff6b5f", "#7fe0a8", "#8fb6ff", "#ffe7b0", "#ff9fc4"];
  for (let i = 0; i < 110; i++) {
    const t = i / 110;
    const y = 1.8 + t * 9.6;
    const r = 4.5 * (1 - t) + 0.5;
    const a = i * 0.9;
    out.bulbs.push({ p: new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r), color: new THREE.Color(cols[i % cols.length]), tree: true });
  }
  // 오너먼트 자리 20개(위→아래, 앞쪽(+z) 반원 위주로 잘 보이게)
  const rows = [1, 2, 3, 4, 5, 5];
  let k = 0;
  rows.forEach((n, row) => {
    const y = 10.2 - row * 1.55;
    const t = (y - 1.8) / 9.6;
    const r = (4.5 * (1 - t) + 0.5) * 0.98;
    for (let j = 0; j < n && k < 20; j++, k++) {
      const a = n === 1 ? 0 : -0.9 + (1.8 / (n - 1)) * j;
      out.treeSlots.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r));
    }
  });
}

// ---------- 가로등 ----------
export function buildLamps(S: Batch, L: Batch, out: PropsOut) {
  for (const l of LAMPS) {
    S.put(G.cyl6, IRON, [l.x, 1.9, l.z], [0, 0, 0], [0.16, 3.8, 0.16]);
    S.put(G.cyl6, IRON, [l.x, 0.15, l.z], [0, 0, 0], [0.45, 0.3, 0.45]);
    S.put(G.cone4, IRON, [l.x, 4.35, l.z], [0, Math.PI / 4, 0], [0.75, 0.35, 0.75]);
    S.put(G.cone4, SNOW, [l.x, 4.45, l.z], [0, Math.PI / 4, 0], [0.55, 0.2, 0.55]);
    L.put(G.box, "#ffe2a0", [l.x, 3.95, l.z], [0, 0, 0], [0.42, 0.55, 0.42]);
    S.put(G.box, IRON, [l.x, 3.65, l.z], [0, 0, 0], [0.5, 0.08, 0.5]);
    // 리본
    S.put(G.box, "#d23a3a", [l.x, 3.1, l.z], [0, 0.6, 0], [0.4, 0.3, 0.05]);
    S.put(G.torus, "#2f7a52", [l.x, 3.25, l.z], [Math.PI / 2, 0, 0], [0.5, 0.5, 0.5]);
    out.glowPoints.push(new THREE.Vector3(l.x, 3.95, l.z));
  }
}

// ---------- 벤치·울타리·눈사람·선물·썰매 ----------
export function buildSmallProps(S: Batch, L: Batch) {
  for (const b of BENCHES) {
    const M = matrixOf(b.x, 0, b.z, b.rot);
    for (let i = 0; i < 3; i++) S.put(G.box, WOOD, [0, 0.55, -0.2 + i * 0.16], [0, 0, 0], [2.2, 0.08, 0.13], M);
    for (let i = 0; i < 2; i++) S.put(G.box, WOOD, [0, 0.85 + i * 0.22, -0.4], [0.2, 0, 0], [2.2, 0.12, 0.06], M);
    for (const sx of [-1, 1]) S.put(G.box, IRON, [sx * 0.95, 0.4, 0], [0, 0, 0], [0.1, 0.8, 0.9], M);
    S.put(G.box, SNOW, [0, 0.62, 0], [0, 0, 0], [2.0, 0.06, 0.4], M);
  }
  for (const s of SNOWMEN) {
    const M = matrixOf(s.x, 0, s.z, rand(s.x) * 6, s.s);
    S.put(G.sphere, SNOW, [0, 0.6, 0], [0, 0, 0], [1.3, 1.2, 1.3], M);
    S.put(G.sphere, SNOW, [0, 1.45, 0], [0, 0, 0], [0.95, 0.9, 0.95], M);
    S.put(G.sphere, SNOW, [0, 2.1, 0], [0, 0, 0], [0.7, 0.68, 0.7], M);
    S.put(G.cone6, "#f08a3c", [0, 2.1, 0.42], [Math.PI / 2, 0, 0], [0.12, 0.4, 0.12], M);
    for (const sx of [-1, 1]) S.put(G.sphereLo, "#222", [sx * 0.14, 2.22, 0.3], [0, 0, 0], [0.07, 0.07, 0.07], M);
    for (let i = 0; i < 3; i++) S.put(G.sphereLo, "#222", [0, 1.65 - i * 0.22, 0.46], [0, 0, 0], [0.08, 0.08, 0.08], M);
    S.put(G.torus, "#d23a3a", [0, 1.82, 0], [Math.PI / 2, 0, 0], [0.62, 0.62, 1.8], M);
    S.put(G.box, "#d23a3a", [0.2, 1.6, 0.3], [0.2, 0, 0.1], [0.14, 0.45, 0.06], M);
    S.put(G.cyl8, "#2b2f45", [0, 2.55, 0], [0, 0, 0.1], [0.55, 0.45, 0.55], M);
    S.put(G.cyl8, "#2b2f45", [0, 2.35, 0], [0, 0, 0.1], [0.85, 0.06, 0.85], M);
    for (const sx of [-1, 1]) S.put(G.cyl6, WOOD, [sx * 0.6, 1.6, 0], [0, 0, sx * -1.0], [0.06, 0.9, 0.06], M);
  }
  // 트리 아래 선물 더미
  const giftCols = [["#d23a3a", "#ffd27a"], ["#2e7d57", "#fff6e5"], ["#4058b8", "#ffd27a"], ["#e0577a", "#ffffff"], ["#b5892b", "#d23a3a"]];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.3;
    const r = 2.3 + rand(i) * 0.6;
    const s = 0.5 + rand(i + 9) * 0.45;
    const [c1, c2] = giftCols[i % giftCols.length];
    const M = matrixOf(Math.sin(a) * r, 0.7, Math.cos(a) * r, a + rand(i) * 0.8);
    S.put(G.box, c1, [0, s / 2, 0], [0, 0, 0], [s, s, s * 0.9], M);
    S.put(G.box, c2, [0, s / 2, 0], [0, 0, 0], [s * 1.02, s * 1.02, 0.1], M);
    S.put(G.box, c2, [0, s / 2, 0], [0, 0, 0], [0.1, s * 1.02, s * 0.92], M);
    S.put(G.torus, c2, [0, s + 0.05, 0], [0, 0, 0], [0.3, 0.3, 0.6], M);
  }
  // 썰매
  {
    const M = matrixOf(SLEIGH.x, 0, SLEIGH.z, SLEIGH.rot);
    S.put(G.box, "#b52f2f", [0, 0.8, 0], [0, 0, 0], [1.6, 0.8, 2.6], M);
    S.put(G.box, "#b52f2f", [0, 1.35, -1.0], [0, 0, 0], [1.6, 0.6, 0.5], M);
    S.put(G.box, "#ffd27a", [0, 1.22, 0], [0, 0, 0], [1.66, 0.1, 2.66], M);
    for (const sx of [-0.7, 0.7]) {
      S.put(G.box, "#d9b25a", [sx, 0.15, 0.1], [0, 0, 0], [0.1, 0.1, 3.0], M);
      S.put(G.torus, "#d9b25a", [sx, 0.45, 1.55], [0, Math.PI / 2, 0], [0.6, 0.6, 0.5], M);
    }
    // 선물 자루
    S.put(G.sphere, "#6b4a2f", [0, 1.7, -0.3], [0, 0, 0], [1.1, 1.1, 1.0], M);
    S.put(G.box, "#2e7d57", [0.3, 1.5, 0.6], [0, 0.4, 0], [0.5, 0.5, 0.5], M);
    S.put(G.box, "#d23a3a", [-0.35, 1.45, 0.7], [0, 0.2, 0], [0.4, 0.4, 0.4], M);
  }
  // 시작 지점 아치(입구)
  {
    const z = 47;
    for (const sx of [-1, 1]) {
      S.put(G.box, "#efd9b8", [sx * 4.3, 2.2, z], [0, 0, 0], [0.8, 4.4, 0.8]);
      S.put(G.cone4, "#a33a34", [sx * 4.3, 4.9, z], [0, Math.PI / 4, 0], [1.4, 1.0, 1.4]);
      S.put(G.cone4, SNOW, [sx * 4.3, 5.05, z], [0, Math.PI / 4, 0], [1.0, 0.6, 1.0]);
    }
    const arch = new THREE.TorusGeometry(4.3, 0.28, 5, 18, Math.PI);
    S.add(arch, "#a33a34", new THREE.Matrix4().makeTranslation(0, 4.3, z));
    const archSnow = new THREE.TorusGeometry(4.3, 0.2, 5, 18, Math.PI);
    S.add(archSnow, SNOW, new THREE.Matrix4().makeTranslation(0, 4.48, z));
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI;
      L.put(G.sphere, ["#ffcf70", "#ff6b5f", "#7fe0a8"][i % 3], [Math.cos(a) * 4.3, 4.3 + Math.sin(a) * 4.3 - 0.35, z + 0.25], [0, 0, 0], [0.16, 0.16, 0.16]);
    }
  }
}

// ---------- 노점 ----------
export function buildStalls(S: Batch, L: Batch, out: PropsOut) {
  STALLS.forEach((st, si) => {
    const M = matrixOf(st.x, 0, st.z, st.rot);
    S.put(G.box, WOOD, [0, 0.55, 0], [0, 0, 0], [3.0, 1.1, 1.6], M);
    S.put(G.box, "#f3e1c4", [0, 1.12, 0.1], [0, 0, 0], [3.2, 0.08, 1.9], M);
    for (const sx of [-1.45, 1.45]) for (const sz of [-0.75, 0.75]) S.put(G.box, WOOD, [sx, 1.6, sz], [0, 0, 0], [0.12, 3.2, 0.12], M);
    // 줄무늬 지붕
    const stripes = 7;
    for (let i = 0; i < stripes; i++) {
      const x = -1.7 + (3.4 / stripes) * (i + 0.5);
      S.put(G.box, i % 2 ? "#fff6e5" : st.color, [x, 3.25, 0.15], [0.32, 0, 0], [3.4 / stripes, 0.08, 2.2], M);
    }
    S.put(G.box, SNOW, [0, 3.36, 0.1], [0.32, 0, 0], [3.3, 0.07, 2.0], M);
    // 상품: 작은 물건들
    for (let i = 0; i < 6; i++) {
      const x = -1.15 + i * 0.46;
      const kind = (i + si) % 3;
      if (kind === 0) S.put(G.sphere, ["#d23a3a", "#ffd27a", "#4058b8"][i % 3], [x, 1.32, 0.25], [0, 0, 0], [0.32, 0.32, 0.32], M);
      else if (kind === 1) S.put(G.box, ["#2e7d57", "#e0577a"][i % 2], [x, 1.32, 0.25], [0, i, 0], [0.3, 0.3, 0.3], M);
      else S.put(G.cyl8, "#fff6e5", [x, 1.3, 0.25], [0, 0, 0], [0.22, 0.28, 0.22], M);
    }
    // 노점 등
    L.put(G.sphere, "#ffe2a0", [0, 2.75, 0.4], [0, 0, 0], [0.3, 0.3, 0.3], M);
    out.glowPoints.push(new THREE.Vector3(0, 2.75, 0.4).applyMatrix4(M));
    // 간판 판
    S.put(G.box, st.color, [0, 2.95, 0.95], [0, 0, 0], [2.0, 0.4, 0.08], M);
  });
}

// ---------- 연못·개울·다리 ----------
export function buildWater(S: Batch, disposables: Array<{ dispose(): void }>) {
  const ice = new THREE.MeshStandardMaterial({ color: "#a9c9ef", roughness: 0.15, metalness: 0.1, flatShading: true });
  disposables.push(ice);
  const group = new THREE.Group();
  const pondG = new THREE.CircleGeometry(POND.r, 28);
  pondG.rotateX(-Math.PI / 2);
  disposables.push(pondG);
  const pond = new THREE.Mesh(pondG, ice);
  pond.position.set(POND.x, 0.05, POND.z);
  group.add(pond);
  const creekG = new THREE.PlaneGeometry(CREEK.w, CREEK.z1 - CREEK.z0);
  creekG.rotateX(-Math.PI / 2);
  disposables.push(creekG);
  const creek = new THREE.Mesh(creekG, ice);
  creek.position.set(CREEK.x, 0.04, (CREEK.z0 + CREEK.z1) / 2);
  group.add(creek);
  // 연못 둘레 눈더미와 울타리
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const r = POND.r + 0.5;
    S.put(G.sphereLo, SNOW, [POND.x + Math.sin(a) * r, 0.1, POND.z + Math.cos(a) * r], [0, a, 0], [1.6, 0.45, 1.0]);
    if (i % 2 === 0 && Math.cos(a) > -0.6) {
      const rr = POND.r + 1.3;
      S.put(G.box, WOOD, [POND.x + Math.sin(a) * rr, 0.55, POND.z + Math.cos(a) * rr], [0, 0, 0], [0.14, 1.1, 0.14]);
      const a2 = ((i + 2) / 26) * Math.PI * 2;
      const mx = POND.x + (Math.sin(a) + Math.sin(a2)) * 0.5 * rr;
      const mz = POND.z + (Math.cos(a) + Math.cos(a2)) * 0.5 * rr;
      const len = 2 * rr * Math.sin(Math.PI / 13);
      for (const y of [0.45, 0.85]) S.put(G.box, WOOD, [mx, y, mz], [0, (a + a2) / 2 + Math.PI / 2, 0], [len, 0.1, 0.08]);
    }
  }
  // 개울 둑 눈
  for (let z = CREEK.z0; z < CREEK.z1; z += 2.4) {
    for (const sx of [-1, 1]) {
      if (Math.abs(z - BRIDGE.z) < BRIDGE.w) continue;
      S.put(G.sphereLo, SNOW, [CREEK.x + sx * (CREEK.w / 2 + 0.2), 0.08, z], [0, z, 0], [1.0, 0.4, 2.0]);
    }
  }
  // 다리(아치형 나무)
  const M = matrixOf(BRIDGE.x, 0, BRIDGE.z, Math.PI / 2);
  const n = 12;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5;
    const z = t * BRIDGE.len;
    const y = 0.35 + Math.cos(t * Math.PI) * 0.6;
    S.put(G.box, WOOD, [0, y, z], [-Math.sin(t * Math.PI) * 0.5, 0, 0], [BRIDGE.w, 0.16, BRIDGE.len / n + 0.06], M);
  }
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const t = i / 6 - 0.5;
      const z = t * (BRIDGE.len - 1);
      const y = 0.35 + Math.cos(t * Math.PI) * 0.6;
      S.put(G.box, WOOD, [sx * (BRIDGE.w / 2), y + 0.5, z], [0, 0, 0], [0.14, 1.0, 0.14], M);
    }
    const arc = new THREE.TorusGeometry(BRIDGE.len, 0.07, 4, 16, 0.92);
    const m2 = new THREE.Matrix4().compose(
      new THREE.Vector3(sx * (BRIDGE.w / 2), 0.95 - BRIDGE.len * 0.885, 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, Math.PI / 2 - 0.46)),
      new THREE.Vector3(1, 1, 1),
    );
    S.add(arc, WOOD, m2.premultiply(M));
  }
  return group;
}

// ---------- 회전목마(움직이는 부분은 그룹으로) ----------
export function buildCarousel(S: Batch, L: Batch, disposables: Array<{ dispose(): void }>) {
  const { x, z, r } = CAROUSEL;
  S.put(G.cyl12, "#d9c3a0", [x, 0.25, z], [0, 0, 0], [r * 2 + 0.6, 0.5, r * 2 + 0.6]);
  S.put(G.cyl12, SNOW, [x, 0.52, z], [0, 0, 0], [r * 2 + 0.7, 0.05, r * 2 + 0.7]);
  const rotor = new THREE.Group();
  rotor.position.set(x, 0, z);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  disposables.push(mat, glowMat);
  const R = new Batch();
  const RL = new Batch();
  R.put(G.cyl12, "#fff3dd", [0, 0.6, 0], [0, 0, 0], [r * 2, 0.2, r * 2]);
  R.put(G.cyl12, "#e7c46a", [0, 2.6, 0], [0, 0, 0], [0.7, 4.2, 0.7]);
  // 지붕(줄무늬 원뿔)
  const segs = 12;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const cone = new THREE.ConeGeometry(r + 0.6, 2.0, 3, 1, false, a, (Math.PI * 2) / segs);
    R.add(cone, i % 2 ? "#d23a3a" : "#fff6e5", new THREE.Matrix4().makeTranslation(0, 5.6, 0));
    cone.dispose();
  }
  R.put(G.cyl12, "#d23a3a", [0, 4.55, 0], [0, 0, 0], [r * 2 + 1.2, 0.35, r * 2 + 1.2]);
  R.put(G.sphere, "#ffd27a", [0, 6.8, 0], [0, 0, 0], [0.4, 0.4, 0.4]);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    RL.put(G.sphere, ["#ffcf70", "#ffe7b0"][i % 2], [Math.sin(a) * (r + 0.6), 4.4, Math.cos(a) * (r + 0.6)], [0, 0, 0], [0.14, 0.14, 0.14]);
  }
  const solid = R.build(mat)!;
  const glow = RL.build(glowMat)!;
  solid.matrixAutoUpdate = true;
  glow.matrixAutoUpdate = true;
  rotor.add(solid, glow);
  // 말(위아래로 움직임)
  const horses: THREE.Object3D[] = [];
  const horseColors = ["#ffffff", "#f3d9b1", "#c9d6f5", "#f6c1cf", "#ffffff", "#e5d4ff"];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const H = new Batch();
    const c = horseColors[i];
    H.put(G.box, c, [0, 0, 0], [0, 0, 0], [0.5, 0.55, 1.2]);
    H.put(G.box, c, [0, 0.45, 0.55], [-0.6, 0, 0], [0.3, 0.7, 0.3]);
    H.put(G.box, c, [0, 0.75, 0.8], [0, 0, 0], [0.3, 0.32, 0.55]);
    H.put(G.box, "#d9b25a", [0, 0.6, 0.45], [-0.6, 0, 0], [0.08, 0.7, 0.35]);
    for (const sx of [-0.18, 0.18]) for (const sz of [-0.45, 0.45]) H.put(G.box, c, [sx, -0.45, sz], [sz > 0 ? -0.4 : 0.4, 0, 0], [0.12, 0.6, 0.12]);
    H.put(G.box, "#d23a3a", [0, 0.32, 0], [0, 0, 0], [0.55, 0.1, 0.5]);
    H.put(G.cyl6, "#e7c46a", [0, 1.0, 0], [0, 0, 0], [0.08, 3.4, 0.08]);
    const hm = H.build(mat)!;
    hm.matrixAutoUpdate = true;
    const holder = new THREE.Group();
    holder.position.set(Math.sin(a) * (r - 1), 1.7, Math.cos(a) * (r - 1));
    holder.rotation.y = a + Math.PI / 2;
    holder.add(hm);
    rotor.add(holder);
    horses.push(holder);
  }
  return { rotor, horses, lights: glow };
}

// ---------- 기찻길 ----------
export function buildTrack(S: Batch) {
  const n = 120;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    S.put(G.box, "#6b4a35", [Math.sin(a) * TRAIN_R, 0.06, Math.cos(a) * TRAIN_R], [0, a, 0], [1.6, 0.12, 0.35]);
  }
  for (const off of [-0.55, 0.55]) {
    const rail = new THREE.TorusGeometry(TRAIN_R + off, 0.06, 3, 160);
    S.add(rail, "#5b5f78", new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0.2, 0));
    rail.dispose();
  }
}

// ---------- 배경 숲·산 ----------
export function buildBackdrop(disposables: Array<{ dispose(): void }>) {
  const group = new THREE.Group();
  const trees: Array<{ x: number; z: number; s: number }> = [];
  for (let i = 0; trees.length < 420 && i < 4000; i++) {
    const a = rand(i * 3) * Math.PI * 2;
    const d = BOUNDARY + 6 + rand(i * 3 + 1) * 66;
    const x = Math.sin(a) * d;
    const z = Math.cos(a) * d;
    trees.push({ x, z, s: 0.9 + rand(i * 3 + 2) * 1.6 });
  }
  // 마을 안 빈 땅에도 몇 그루
  for (let i = 0; i < 60; i++) {
    const a = rand(i * 11 + 5) * Math.PI * 2;
    const d = 16 + rand(i * 11 + 6) * (BOUNDARY - 18);
    const p = { x: Math.sin(a) * d, z: Math.cos(a) * d };
    if (ROADS.some((r) => distToSegment(p, r.a, r.b) < r.w / 2 + 3)) continue;
    if (Math.hypot(p.x - POND.x, p.z - POND.z) < POND.r + 3) continue;
    if (Math.abs(p.x - CREEK.x) < 4) continue;
    if (Math.hypot(p.x - CAROUSEL.x, p.z - CAROUSEL.z) < CAROUSEL.r + 3) continue;
    if (Math.abs(Math.hypot(p.x, p.z) - TRAIN_R) < 2.5) continue;
    trees.push({ ...p, s: 0.7 + rand(i) * 0.6 });
  }
  const leafA = new THREE.ConeGeometry(1.6, 3.2, 7);
  const leafB = new THREE.ConeGeometry(1.2, 2.6, 7);
  const cap = new THREE.ConeGeometry(0.7, 1.3, 7);
  disposables.push(leafA, leafB, cap);
  const leafMat = new THREE.MeshLambertMaterial({ color: "#1f5a42", flatShading: true });
  const leafMat2 = new THREE.MeshLambertMaterial({ color: "#256b4d", flatShading: true });
  const snowMat = new THREE.MeshLambertMaterial({ color: SNOW, flatShading: true });
  disposables.push(leafMat, leafMat2, snowMat);
  const iA = new THREE.InstancedMesh(leafA, leafMat, trees.length);
  const iB = new THREE.InstancedMesh(leafB, leafMat2, trees.length);
  const iC = new THREE.InstancedMesh(cap, snowMat, trees.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  trees.forEach((t, i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand(i) * 6);
    const base = Math.max(0, Math.hypot(t.x, t.z) - BOUNDARY - 8);
    const y0 = Math.pow(base / 30, 1.6) * 6;
    m.compose(new THREE.Vector3(t.x, y0 + 1.6 * t.s, t.z), q, new THREE.Vector3(t.s, t.s, t.s));
    iA.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(t.x, y0 + 3.4 * t.s, t.z), q, new THREE.Vector3(t.s, t.s, t.s));
    iB.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(t.x, y0 + 4.5 * t.s, t.z), q, new THREE.Vector3(t.s, t.s, t.s));
    iC.setMatrixAt(i, m);
  });
  group.add(iA, iB, iC);
  // 먼 산
  const mountain = new THREE.ConeGeometry(1, 1, 6);
  const mountainCap = new THREE.ConeGeometry(1, 1, 6);
  disposables.push(mountain, mountainCap);
  // 먼 산은 안개를 받지 않게 해 밤하늘 아래 실루엣으로 보이게
  const mMat = new THREE.MeshBasicMaterial({ color: "#1c2654", fog: false });
  const capMat = new THREE.MeshBasicMaterial({ color: "#7d89bd", fog: false });
  disposables.push(mMat, capMat);
  const n = 22;
  const im = new THREE.InstancedMesh(mountain, mMat, n);
  const ic = new THREE.InstancedMesh(mountainCap, capMat, n);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand(i) * 0.2;
    const d = 150 + rand(i + 3) * 30;
    const h = 30 + rand(i + 7) * 35;
    const w = 32 + rand(i + 11) * 20;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand(i) * 3);
    m.compose(new THREE.Vector3(Math.sin(a) * d, h / 2 - 2, Math.cos(a) * d), q, new THREE.Vector3(w, h, w));
    im.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(Math.sin(a) * d, h - 2 - h * 0.15 + 0.4, Math.cos(a) * d), q, new THREE.Vector3(w * 0.33, h * 0.3, w * 0.33));
    ic.setMatrixAt(i, m);
  }
  group.add(im, ic);
  return group;
}

/** 전구줄(두 점 사이 처진 선) 위치 */
export function catenary(a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = a.clone().lerp(b, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    pts.push(p);
  }
  return pts;
}

export { prism };
