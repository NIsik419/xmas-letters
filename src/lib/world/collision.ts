/** 2D(xz 평면) 충돌. 캐릭터는 원, 장애물은 원 또는 회전된 상자. 순수 함수라 단위 테스트합니다. */

export type Vec2 = { x: number; z: number };
export type CircleCollider = { kind: "circle"; x: number; z: number; r: number };
/** rot: y축 회전(라디안). 로컬 +z가 world (sin rot, cos rot) 방향 */
export type BoxCollider = { kind: "box"; x: number; z: number; hw: number; hd: number; rot: number };
export type Collider = CircleCollider | BoxCollider;

/** 원(p, r)을 장애물 밖으로 밀어냅니다. 반환: 새 위치 */
export function pushOut(p: Vec2, r: number, c: Collider): Vec2 {
  if (c.kind === "circle") {
    const dx = p.x - c.x;
    const dz = p.z - c.z;
    const d = Math.hypot(dx, dz);
    const min = r + c.r;
    if (d >= min) return p;
    if (d < 1e-6) return { x: c.x + min, z: c.z };
    const k = min / d;
    return { x: c.x + dx * k, z: c.z + dz * k };
  }
  // 상자 로컬 좌표로
  const s = Math.sin(c.rot);
  const co = Math.cos(c.rot);
  const dx = p.x - c.x;
  const dz = p.z - c.z;
  // world → local (로컬 x축 = (cos, -sin), 로컬 z축 = (sin, cos))
  const lx = dx * co - dz * s;
  const lz = dx * s + dz * co;
  const cx = Math.max(-c.hw, Math.min(c.hw, lx));
  const cz = Math.max(-c.hd, Math.min(c.hd, lz));
  let ox = lx - cx;
  let oz = lz - cz;
  let d = Math.hypot(ox, oz);
  let nlx = lx;
  let nlz = lz;
  if (d > 1e-6) {
    if (d >= r) return p;
    nlx = cx + (ox / d) * r;
    nlz = cz + (oz / d) * r;
  } else {
    // 중심이 상자 안: 가장 가까운 면으로
    const px = c.hw - Math.abs(lx);
    const pz = c.hd - Math.abs(lz);
    if (px < pz) nlx = Math.sign(lx || 1) * (c.hw + r);
    else nlz = Math.sign(lz || 1) * (c.hd + r);
    ox = oz = d = 0;
  }
  // local → world
  return { x: c.x + nlx * co + nlz * s, z: c.z - nlx * s + nlz * co };
}

export function insideBox(p: Vec2, c: BoxCollider, pad = 0): boolean {
  const s = Math.sin(c.rot);
  const co = Math.cos(c.rot);
  const dx = p.x - c.x;
  const dz = p.z - c.z;
  const lx = dx * co - dz * s;
  const lz = dx * s + dz * co;
  return Math.abs(lx) <= c.hw + pad && Math.abs(lz) <= c.hd + pad;
}

/** 이동 후 위치를 모든 장애물과 경계 원 안으로 정리 */
export function resolve(p: Vec2, r: number, colliders: Collider[], boundary: number, iterations = 3): Vec2 {
  let q = p;
  for (let i = 0; i < iterations; i++) {
    for (const c of colliders) {
      // 대략적인 거리 거르기
      const reach = c.kind === "circle" ? c.r : Math.hypot(c.hw, c.hd);
      if (Math.abs(q.x - c.x) > reach + r + 0.5 || Math.abs(q.z - c.z) > reach + r + 0.5) continue;
      q = pushOut(q, r, c);
    }
    const d = Math.hypot(q.x, q.z);
    if (d > boundary - r) {
      const k = (boundary - r) / d;
      q = { x: q.x * k, z: q.z * k };
    }
  }
  return q;
}

export function blocked(p: Vec2, r: number, colliders: Collider[]): boolean {
  return colliders.some((c) => {
    const q = pushOut(p, r, c);
    return Math.abs(q.x - p.x) > 1e-6 || Math.abs(q.z - p.z) > 1e-6;
  });
}
