import * as THREE from "three";
import { Batch, G, matrixOf, prism } from "./geo";
import type { BuildingSpec } from "./layout";
import { labelTexture } from "../village3d/textures";

/**
 * 가게·우체국 건물. 지붕 모양, 차양, 진열창, 굴뚝, 문 위치, 돌출창, 발코니가 건물마다 달라
 * 실루엣이 서로 다르게 보이도록 만듭니다. 모든 좌표는 건물 로컬(정면 +z, 바닥 y=0).
 */

export type BuildCtx = {
  solid: Batch;
  glow: Batch;
  signs: THREE.Group;
  glowPoints: THREE.Vector3[];
  chimneys: THREE.Vector3[];
  eaves: Array<[THREE.Vector3, THREE.Vector3]>;
  disposables: Array<{ dispose(): void }>;
  label: (id: string) => string;
};

const SNOW = "#f3f6ff";
const DARK = "#3b2a22";
const WINDOW = "#ffc56a";
const DISPLAY = "#ffd99a";
const WREATH = "#2f7a52";

export function buildBuilding(spec: BuildingSpec, ctx: BuildCtx) {
  const M = matrixOf(spec.x, 0, spec.z, spec.rot);
  const { w, d, h } = spec;
  const S = ctx.solid;
  const L = ctx.glow;
  const put = (geo: THREE.BufferGeometry, color: string, p: [number, number, number], r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1], batch: Batch = S) =>
    batch.put(geo, color, p, r, s, M);
  const world = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(M);

  // ---------- 몸체 ----------
  put(G.box, spec.wall, [0, h / 2, 0], [0, 0, 0], [w, h, d]);
  put(G.box, "#8a7a6e", [0, 0.25, 0], [0, 0, 0], [w + 0.25, 0.5, d + 0.25]); // 돌 받침
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(G.box, spec.trim, [sx * (w / 2), h / 2, sz * (d / 2)], [0, 0, 0], [0.28, h, 0.28]);
  const floorH = h / spec.floors;
  for (let f = 1; f < spec.floors; f++) put(G.box, spec.trim, [0, f * floorH, d / 2 + 0.06], [0, 0, 0], [w, 0.2, 0.12]);
  put(G.box, spec.trim, [0, h - 0.08, 0], [0, 0, 0], [w + 0.2, 0.18, d + 0.2]); // 처마 띠

  // ---------- 창문 ----------
  const win = (x: number, y: number, z: number, ww: number, wh: number, ry: number, color = WINDOW) => {
    // 창은 빛나는 판 + 틀 + 십자살 + 창턱 눈
    put(G.box, color, [x, y, z], [0, ry, 0], [ww, wh, 0.08], L);
    const fx = Math.cos(ry);
    const fz = -Math.sin(ry);
    const nx = Math.sin(ry) * 0.05;
    const nz = Math.cos(ry) * 0.05;
    put(G.box, spec.trim, [x + nx, y + wh / 2, z + nz], [0, ry, 0], [ww + 0.18, 0.1, 0.1]);
    put(G.box, spec.trim, [x + nx, y - wh / 2, z + nz], [0, ry, 0], [ww + 0.24, 0.12, 0.18]);
    put(G.box, SNOW, [x + nx * 2, y - wh / 2 + 0.09, z + nz * 2], [0, ry, 0], [ww + 0.1, 0.08, 0.16]);
    for (const sx of [-1, 1]) put(G.box, spec.trim, [x + nx + fx * sx * (ww / 2), y, z + nz + fz * sx * (ww / 2)], [0, ry, 0], [0.1, wh, 0.1]);
    put(G.box, spec.trim, [x + nx, y, z + nz], [0, ry, 0], [0.06, wh, 0.06]);
    put(G.box, spec.trim, [x + nx, y, z + nz], [0, ry, 0], [ww, 0.06, 0.06]);
    ctx.glowPoints.push(world(x + Math.sin(ry) * 0.5, y, z + Math.cos(ry) * 0.5));
  };

  const doorX = spec.door * (w / 2 - 1.25);
  const fz = d / 2 + 0.04;
  // 1층 정면
  if (spec.display) {
    const dispX = spec.door === 0 ? 0 : -spec.door * (w / 2 - 2.0);
    if (spec.door === 0) {
      win(-w / 4 - 0.35, 1.45, fz, Math.min(2.2, w / 3), 1.5, 0, DISPLAY);
      win(w / 4 + 0.35, 1.45, fz, Math.min(2.2, w / 3), 1.5, 0, DISPLAY);
    } else {
      win(dispX, 1.45, fz, 2.6, 1.6, 0, DISPLAY);
    }
  } else {
    win(-spec.door * (w / 4), 1.6, fz, 1.0, 1.2, 0);
  }
  // 위층 정면
  for (let f = 1; f < spec.floors; f++) {
    const y = f * floorH + floorH * 0.55;
    const n = w > 6.8 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (w / n);
      if (spec.bay && i === Math.floor(n / 2)) continue;
      win(x, y, fz, 0.9, 1.1, 0);
    }
  }
  // 옆면 창
  for (const side of [-1, 1]) {
    const ry = side * (Math.PI / 2);
    for (let f = 0; f < spec.floors; f++) {
      const y = f * floorH + floorH * 0.55;
      win(side * (w / 2 + 0.04), y, d * 0.15, 0.9, 1.0, ry);
    }
  }

  // ---------- 문 ----------
  put(G.box, DARK, [doorX, 1.05, fz], [0, 0, 0], [1.1, 2.1, 0.12]);
  put(G.cyl8, DARK, [doorX, 2.1, fz], [0, 0, Math.PI / 2], [1.1, 0.12, 1.1]); // 둥근 윗부분 느낌
  put(G.box, spec.trim, [doorX, 2.25, fz + 0.04], [0, 0, 0], [1.4, 0.16, 0.14]);
  for (const sx of [-1, 1]) put(G.box, spec.trim, [doorX + sx * 0.62, 1.1, fz + 0.04], [0, 0, 0], [0.14, 2.2, 0.14]);
  put(G.box, "#9a8b7e", [doorX, 0.08, fz + 0.5], [0, 0, 0], [1.6, 0.16, 0.9]); // 계단
  put(G.torus, WREATH, [doorX, 1.5, fz + 0.1], [0, 0, 0], [0.55, 0.55, 0.9]); // 리스
  put(G.sphereLo, "#d23a3a", [doorX, 1.22, fz + 0.14], [0, 0, 0], [0.16, 0.16, 0.16]);
  put(G.sphere, "#ffd27a", [doorX + 0.38, 1.05, fz + 0.1], [0, 0, 0], [0.08, 0.08, 0.08], L); // 손잡이
  ctx.glowPoints.push(world(doorX, 2.6, fz + 0.4)); // 문 위 등

  // ---------- 차양 ----------
  if (spec.awning) {
    const aw = spec.display && spec.door === 0 ? w - 0.6 : spec.display ? 3.4 : 1.8;
    const ax = spec.display && spec.door !== 0 ? -spec.door * (w / 2 - 2.0) : spec.door === 0 ? 0 : doorX;
    const stripes = Math.max(4, Math.round(aw / 0.45));
    const sw = aw / stripes;
    for (let i = 0; i < stripes; i++) {
      const x = ax - aw / 2 + sw * (i + 0.5);
      put(G.box, spec.awning[i % 2], [x, 2.75, fz + 0.55], [0.42, 0, 0], [sw, 0.08, 1.25]);
      put(G.box, spec.awning[i % 2], [x, 2.38, fz + 1.12], [0, 0, 0], [sw, 0.28, 0.05]); // 늘어진 가장자리
    }
    put(G.box, SNOW, [ax, 2.86, fz + 0.5], [0.42, 0, 0], [aw - 0.1, 0.07, 1.1]);
  }

  // ---------- 간판 ----------
  {
    const text = ctx.label(spec.shop ?? spec.id);
    const lt = labelTexture(text, "#21243a", "#fff2d0");
    ctx.disposables.push(lt.texture);
    const sh = spec.id === "post" ? 0.9 : 0.62;
    const geo = new THREE.PlaneGeometry(sh * lt.aspect, sh);
    ctx.disposables.push(geo);
    const mat = new THREE.MeshBasicMaterial({ map: lt.texture, transparent: true, toneMapped: false });
    ctx.disposables.push(mat);
    const sign = new THREE.Mesh(geo, mat);
    const sy = spec.floors > 1 ? floorH - 0.25 : spec.awning ? 3.35 : 2.85;
    sign.position.copy(world(0, Math.min(sy, h - 0.45), fz + 0.12));
    sign.rotation.y = spec.rot;
    ctx.signs.add(sign);
    // 돌출 간판(블레이드)
    const bx = spec.door === 0 ? -w / 2 + 0.4 : doorX - spec.door * 0.9;
    put(G.box, "#2b2f45", [bx, 3.1, fz + 0.6], [0, 0, 0], [0.08, 0.08, 1.0]);
    put(G.box, spec.roofColor, [bx, 2.7, fz + 0.9], [0, 0, 0], [0.08, 0.6, 0.6]);
  }

  // ---------- 돌출창·발코니 ----------
  if (spec.bay && spec.floors > 1) {
    const y = floorH + floorH * 0.5;
    put(G.box, spec.wall, [0, y, fz + 0.4], [0, 0, 0], [2.2, 1.6, 0.8]);
    put(G.box, spec.roofColor, [0, y + 0.95, fz + 0.45], [0.3, 0, 0], [2.5, 0.18, 1.0]);
    put(G.box, SNOW, [0, y + 1.05, fz + 0.45], [0.3, 0, 0], [2.3, 0.08, 0.9]);
    win(0, y, fz + 0.82, 1.6, 1.0, 0);
  }
  if (spec.balcony && spec.floors > 1) {
    const y = floorH;
    put(G.box, spec.trim, [0, y + 0.05, fz + 0.55], [0, 0, 0], [3.2, 0.14, 1.1]);
    put(G.box, SNOW, [0, y + 0.15, fz + 0.55], [0, 0, 0], [3.0, 0.06, 0.95]);
    for (let i = 0; i <= 8; i++) put(G.box, DARK, [-1.5 + i * 0.375, y + 0.45, fz + 1.05], [0, 0, 0], [0.05, 0.7, 0.05]);
    put(G.box, DARK, [0, y + 0.82, fz + 1.05], [0, 0, 0], [3.1, 0.07, 0.07]);
  }

  // ---------- 지붕 ----------
  const ov = 0.45;
  const D = d + ov * 2;
  let rh = w * 0.5;
  // (x0,y0)→(x1,y1) 단면을 잇는 경사판 + 위에 눈. 정면 방향(z)으로 길게.
  const slab = (x0: number, y0: number, x1: number, y1: number, depth = D, color = spec.roofColor, snow = true, zc = 0) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const ang = Math.atan2(y1 - y0, x1 - x0);
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    put(G.box, color, [cx, h + cy, zc], [0, 0, ang], [len + 0.05, 0.26, depth]);
    if (snow) {
      const nx = -Math.sin(ang) * 0.17;
      const ny = Math.cos(ang) * 0.17;
      put(G.box, SNOW, [cx + nx, h + cy + ny, zc], [0, 0, ang], [len - 0.12, 0.12, depth - 0.12]);
    }
  };
  const gableWall = (pts: Array<[number, number]>, depth = d) => {
    S.add(prism(pts, depth), spec.wall, new THREE.Matrix4().makeTranslation(0, h, 0).premultiply(M));
  };
  const atticWindow = (y: number) => {
    put(G.cyl12, WINDOW, [0, h + y, fz], [Math.PI / 2, 0, 0], [0.8, 0.08, 0.8], L);
    put(G.torus, spec.trim, [0, h + y, fz + 0.05], [0, 0, 0], [0.85, 0.85, 0.6]);
    ctx.glowPoints.push(world(0, h + y, fz + 0.5));
  };
  let ridgeTop = h;

  switch (spec.roof) {
    case "gable":
    case "turret": {
      rh = w * 0.48;
      gableWall([[-w / 2, 0], [w / 2, 0], [0, rh - 0.15]]);
      slab(-w / 2 - ov, -0.2, 0, rh);
      slab(0, rh, w / 2 + ov, -0.2);
      atticWindow(rh * 0.42);
      ridgeTop = h + rh;
      if (spec.roof === "turret") {
        const tx = -spec.door * 0 + (spec.door >= 0 ? -w / 2 : w / 2);
        const tz = d / 2;
        const th = h + 2.4;
        put(G.cyl12, spec.wall, [tx, th / 2, tz], [0, 0, 0], [2.2, th, 2.2]);
        put(G.cyl12, spec.trim, [tx, th, tz], [0, 0, 0], [2.4, 0.2, 2.4]);
        put(G.cone8, spec.roofColor, [tx, th + 1.6, tz], [0, 0, 0], [2.7, 3.2, 2.7]);
        put(G.cone8, SNOW, [tx, th + 2.45, tz], [0, 0, 0], [1.35, 1.6, 1.35]);
        put(G.sphere, "#ffd27a", [tx, th + 3.35, tz], [0, 0, 0], [0.25, 0.25, 0.25], L);
        for (let f = 0; f < 2; f++) {
          const y = 1.6 + f * 2.2;
          put(G.box, WINDOW, [tx, y, tz + 1.08], [0, 0, 0], [0.6, 0.9, 0.08], L);
          ctx.glowPoints.push(world(tx, y, tz + 1.5));
        }
        ridgeTop = th + 3.3;
      }
      break;
    }
    case "saltbox": {
      // 앞은 짧고 가파르게, 뒤는 길게(용마루가 좌우 방향)
      rh = 2.6;
      const zf = d / 2 + ov;
      const zb = -d / 2 - ov;
      const zr = d * 0.18;
      const W = w + ov * 2;
      const lenF = Math.hypot(zf - zr, rh);
      const angF = Math.atan2(rh, zf - zr);
      put(G.box, spec.roofColor, [0, h + rh / 2, (zf + zr) / 2], [angF, 0, 0], [W, 0.26, lenF]);
      put(G.box, SNOW, [0, h + rh / 2 + 0.16, (zf + zr) / 2 - 0.05], [angF, 0, 0], [W - 0.15, 0.12, lenF - 0.12]);
      const lenB = Math.hypot(zr - zb, rh);
      const angB = -Math.atan2(rh, zr - zb);
      put(G.box, spec.roofColor, [0, h + rh / 2, (zr + zb) / 2], [angB, 0, 0], [W, 0.26, lenB]);
      put(G.box, SNOW, [0, h + rh / 2 + 0.16, (zr + zb) / 2 + 0.05], [angB, 0, 0], [W - 0.15, 0.12, lenB - 0.12]);
      // 옆 박공 벽
      for (const sx of [-1, 1]) {
        const g = prism([[-d / 2, 0], [d / 2, 0], [zr, rh - 0.15]], 0.2);
        const m = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(sx * (w / 2 - 0.1), h, 0).premultiply(M);
        S.add(g, spec.wall, m);
      }
      // 지붕창(도머)
      put(G.box, spec.wall, [0, h + 0.9, zf - 1.1], [0, 0, 0], [1.4, 1.2, 1.2]);
      put(G.cone4, spec.roofColor, [0, h + 1.8, zf - 1.1], [0, Math.PI / 4, 0], [2.2, 0.8, 2.0]);
      win(0, h + 0.9, zf - 0.48, 0.8, 0.7, 0);
      ridgeTop = h + rh;
      break;
    }
    case "gambrel": {
      rh = 3.2;
      const bx = w / 2 + ov;
      const kx = w * 0.32;
      const ky = rh * 0.62;
      gableWall([[-w / 2, 0], [w / 2, 0], [kx - 0.2, ky - 0.1], [0, rh - 0.15], [-kx + 0.2, ky - 0.1]]);
      slab(-bx, -0.2, -kx, ky);
      slab(-kx, ky, 0, rh);
      slab(0, rh, kx, ky);
      slab(kx, ky, bx, -0.2);
      atticWindow(rh * 0.45);
      // 다락 문(빵집 헛간 느낌)
      put(G.box, spec.trim, [0, h + rh * 0.45, fz + 0.02], [0, 0, Math.PI / 4], [1.25, 0.1, 0.1]);
      ridgeTop = h + rh;
      break;
    }
    case "hip": {
      rh = Math.min(w, d) * 0.45;
      const sx = (w + ov * 2) / 0.707;
      const sz = (d + ov * 2) / 0.707;
      put(G.cone4, spec.roofColor, [0, h + rh / 2, 0], [0, Math.PI / 4, 0], [sx, rh, sz]);
      put(G.cone4, SNOW, [0, h + rh / 2 + 0.14, 0], [0, Math.PI / 4, 0], [sx * 0.9, rh * 0.95, sz * 0.9]);
      // 앞쪽 작은 박공 지붕창
      put(G.box, spec.wall, [0, h + 0.7, d / 2 - 0.3], [0, 0, 0], [1.6, 1.4, 1.2]);
      const dg = prism([[-1.0, 0], [1.0, 0], [0, 0.9]], 1.5);
      S.add(dg, spec.roofColor, new THREE.Matrix4().makeTranslation(0, h + 1.4, d / 2 - 0.3).premultiply(M));
      win(0, h + 0.75, d / 2 + 0.32, 0.8, 0.8, 0);
      ridgeTop = h + rh;
      break;
    }
    case "stepped": {
      // 네덜란드식 계단 박공(정면)
      rh = 3.4;
      const steps: Array<[number, number]> = [];
      const n = 4;
      const half = w / 2;
      for (let i = 0; i <= n; i++) {
        const x = -half + (half / (n + 0.5)) * i;
        const y = (rh / (n + 1)) * i;
        steps.push([x, y], [x, y + rh / (n + 1)]);
      }
      const right = steps.map(([x, y]) => [-x, y] as [number, number]).reverse();
      const facade: Array<[number, number]> = [[-half, 0], ...steps.slice(1), ...right.slice(0, -1), [half, 0]];
      for (const zz of [d / 2 - 0.25, -d / 2 + 0.25]) {
        S.add(prism(facade, 0.5), spec.wall, new THREE.Matrix4().makeTranslation(0, h, zz).premultiply(M));
      }
      // 계단마다 눈과 장식
      for (let i = 0; i <= n; i++) {
        const x = -half + (half / (n + 0.5)) * i;
        const y = (rh / (n + 1)) * (i + 1);
        for (const sx of [-1, 1]) put(G.box, SNOW, [sx * (x + 0.2), h + y + 0.06, d / 2 - 0.25], [0, 0, 0], [0.5, 0.12, 0.55]);
      }
      put(G.sphere, spec.roofColor, [0, h + rh + 0.4, d / 2 - 0.25], [0, 0, 0], [0.55, 0.55, 0.55]);
      slab(-w / 2 + 0.3, 0, 0, rh - 0.5, d - 0.9);
      slab(0, rh - 0.5, w / 2 - 0.3, 0, d - 0.9);
      atticWindow(rh * 0.42);
      ridgeTop = h + rh + 0.6;
      break;
    }
    case "dome": {
      put(G.box, spec.trim, [0, h + 0.15, 0], [0, 0, 0], [w + 0.5, 0.3, d + 0.5]);
      put(G.box, SNOW, [0, h + 0.33, 0], [0, 0, 0], [w + 0.3, 0.1, d + 0.3]);
      const r = Math.min(w, d) * 0.36;
      put(G.cyl8, spec.wall, [0, h + 0.9, 0], [0, 0, 0], [r * 2, 1.2, r * 2]);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        put(G.box, WINDOW, [Math.sin(a) * r * 0.98, h + 0.95, Math.cos(a) * r * 0.98], [0, a, 0], [0.35, 0.6, 0.06], L);
      }
      const dome = new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
      S.add(dome, spec.roofColor, new THREE.Matrix4().compose(new THREE.Vector3(0, h + 1.5, 0), new THREE.Quaternion(), new THREE.Vector3(r * 1.08, r * 1.15, r * 1.08)).premultiply(M));
      const cap = new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 3.2);
      S.add(cap, SNOW, new THREE.Matrix4().compose(new THREE.Vector3(0, h + 1.56, 0), new THREE.Quaternion(), new THREE.Vector3(r * 1.1, r * 1.17, r * 1.1)).premultiply(M));
      put(G.cone6, "#d9b25a", [0, h + 1.5 + r * 1.15 + 0.6, 0], [0, 0, 0], [0.35, 1.3, 0.35]);
      put(G.sphere, "#ffd27a", [0, h + 1.5 + r * 1.15 + 1.35, 0], [0, 0, 0], [0.22, 0.22, 0.22], L);
      ctx.glowPoints.push(world(0, h + 0.95, r + 0.6));
      ridgeTop = h + 1.5 + r * 1.15 + 1.4;
      break;
    }
    case "mansard": {
      // 우체국: 가파른 망사드 + 평지붕 + 시계탑
      rh = 2.3;
      const sx = (w + ov * 2) / 0.707;
      const sz = (d + ov * 2) / 0.707;
      const trunc = new THREE.CylinderGeometry(0.36, 0.5, 1, 4, 1);
      S.add(trunc, spec.roofColor, new THREE.Matrix4().compose(new THREE.Vector3(0, h + rh / 2, 0), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4), new THREE.Vector3(sx, rh, sz)).premultiply(M));
      put(G.box, SNOW, [0, h + rh + 0.06, 0], [0, 0, 0], [(w + ov * 2) * 0.72, 0.14, (d + ov * 2) * 0.72]);
      // 지붕창 여러 개
      for (const x of [-w * 0.32, w * 0.32]) {
        put(G.box, spec.wall, [x, h + 1.1, d / 2 + 0.05], [0, 0, 0], [1.3, 1.3, 0.9]);
        put(G.cone4, spec.roofColor, [x, h + 2.05, d / 2 + 0.05], [0, Math.PI / 4, 0], [2.0, 0.7, 1.5]);
        put(G.cone4, SNOW, [x, h + 2.15, d / 2 + 0.05], [0, Math.PI / 4, 0], [1.7, 0.55, 1.2]);
        win(x, h + 1.1, d / 2 + 0.52, 0.75, 0.8, 0);
      }
      // 시계탑
      const tw = 2.8;
      const tH = 7.5;
      const tz = 0.5;
      put(G.box, spec.wall, [0, h + tH / 2, tz], [0, 0, 0], [tw, tH, tw]);
      put(G.box, spec.trim, [0, h + tH, tz], [0, 0, 0], [tw + 0.4, 0.3, tw + 0.4]);
      put(G.cyl12, "#fff3d0", [0, h + tH - 1.8, tz + tw / 2 + 0.03], [Math.PI / 2, 0, 0], [1.9, 0.08, 1.9], L);
      put(G.box, DARK, [0, h + tH - 1.55, tz + tw / 2 + 0.09], [0, 0, 0], [0.12, 0.6, 0.04]);
      put(G.box, DARK, [0.2, h + tH - 1.8, tz + tw / 2 + 0.09], [0, 0, -1.1], [0.1, 0.5, 0.04]);
      ctx.glowPoints.push(world(0, h + tH - 1.8, tz + tw / 2 + 0.6));
      put(G.cone4, spec.roofColor, [0, h + tH + 1.6, tz], [0, Math.PI / 4, 0], [tw * 1.55, 3.0, tw * 1.55]);
      put(G.cone4, SNOW, [0, h + tH + 2.3, tz], [0, Math.PI / 4, 0], [tw * 0.8, 1.6, tw * 0.8]);
      put(G.cyl6, "#d9b25a", [0, h + tH + 3.6, tz], [0, 0, 0], [0.08, 1.2, 0.08]);
      put(G.box, "#d23a3a", [0.35, h + tH + 3.9, tz], [0, 0, 0], [0.6, 0.38, 0.03]);
      // 종탑 창
      for (const side of [-1, 1]) put(G.box, WINDOW, [side * (tw / 2 + 0.03), h + tH - 1.4, tz], [0, Math.PI / 2, 0], [0.8, 1.6, 0.06], L);
      // 기둥 현관
      for (const x of [-2.2, -0.9, 0.9, 2.2]) put(G.cyl8, spec.trim, [x, 1.6, d / 2 + 1.0], [0, 0, 0], [0.42, 3.2, 0.42]);
      put(G.box, spec.trim, [0, 3.35, d / 2 + 0.95], [0, 0, 0], [5.6, 0.35, 2.3]);
      put(G.box, SNOW, [0, 3.58, d / 2 + 0.95], [0, 0, 0], [5.4, 0.12, 2.1]);
      put(G.box, "#9a8b7e", [0, 0.12, d / 2 + 1.0], [0, 0, 0], [6.2, 0.24, 2.6]);
      // 큰 우체통
      put(G.cyl12, "#d23a3a", [w / 2 - 0.6, 0.75, d / 2 + 1.9], [0, 0, 0], [0.8, 1.5, 0.8]);
      put(G.sphere, SNOW, [w / 2 - 0.6, 1.55, d / 2 + 1.9], [0, 0, 0], [0.85, 0.4, 0.85]);
      ridgeTop = h + tH + 4.2;
      break;
    }
    case "flat":
    default: {
      put(G.box, spec.trim, [0, h + 0.25, 0], [0, 0, 0], [w + 0.4, 0.5, d + 0.4]);
      put(G.box, SNOW, [0, h + 0.55, 0], [0, 0, 0], [w + 0.2, 0.12, d + 0.2]);
      ridgeTop = h + 0.6;
    }
  }

  // ---------- 굴뚝 ----------
  if (spec.chimney !== undefined) {
    const cx = spec.chimney * (w * 0.28);
    const cz = -d * 0.18;
    const top = Math.max(h + rh * 0.55, h + 1.6) + 1.0;
    put(G.box, "#7a4a3e", [cx, (h + top) / 2, cz], [0, 0, 0], [0.75, top - h, 0.75]);
    put(G.box, "#5e3a31", [cx, top, cz], [0, 0, 0], [0.95, 0.22, 0.95]);
    put(G.box, SNOW, [cx, top + 0.16, cz], [0, 0, 0], [0.9, 0.1, 0.9]);
    ctx.chimneys.push(world(cx, top + 0.3, cz));
  }

  // ---------- 처마 전구줄, 쌓인 눈 ----------
  ctx.eaves.push([world(-w / 2 - 0.3, h - 0.05, d / 2 + 0.35), world(w / 2 + 0.3, h - 0.05, d / 2 + 0.35)]);
  for (let i = 0; i < 5; i++) {
    const x = -w / 2 + (w / 5) * (i + 0.5);
    if (Math.abs(x - doorX) < 1) continue;
    put(G.sphereLo, SNOW, [x, 0.05, fz + 0.35], [0, i, 0], [1.1, 0.35, 0.7]);
  }
  // 문 옆 작은 화분 트리
  for (const sx of [-1, 1]) {
    const px = doorX + sx * 0.95;
    if (Math.abs(px) > w / 2 - 0.3) continue;
    put(G.box, "#7a4a3e", [px, 0.25, fz + 0.4], [0, 0, 0], [0.4, 0.5, 0.4]);
    put(G.cone6, "#2a6e4b", [px, 0.95, fz + 0.4], [0, 0, 0], [0.6, 1.0, 0.6]);
  }
  return { ridgeTop };
}
