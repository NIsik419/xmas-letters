import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * 정적 지오메트리 묶음. 조각마다 색을 정점 색으로 칠해 두었다가 한 번에 합쳐
 * 재질 하나·드로우콜 하나로 그립니다(로우폴리 평면 셰이딩).
 */
export class Batch {
  private parts: THREE.BufferGeometry[] = [];
  private tmp = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();

  /** geo는 내부에서 복제·변형되므로 재사용해도 됩니다. */
  add(geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, matrix?: THREE.Matrix4) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute("uv");
    if (g.getAttribute("uv1")) g.deleteAttribute("uv1");
    if (matrix) g.applyMatrix4(matrix);
    const c = new THREE.Color(color);
    const n = g.getAttribute("position").count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    g.computeVertexNormals();
    // normal 외의 추가 속성이 없도록 정리
    for (const name of Object.keys(g.attributes)) {
      if (name !== "position" && name !== "normal" && name !== "color") g.deleteAttribute(name);
    }
    g = g as THREE.BufferGeometry;
    this.parts.push(g);
    return this;
  }

  /** 위치·회전(오일러 y,x,z)·크기로 넣기 */
  put(
    geo: THREE.BufferGeometry,
    color: THREE.ColorRepresentation,
    p: [number, number, number],
    r: [number, number, number] = [0, 0, 0],
    s: [number, number, number] = [1, 1, 1],
    parent?: THREE.Matrix4,
  ) {
    this.e.set(r[0], r[1], r[2], "YXZ");
    this.q.setFromEuler(this.e);
    this.tmp.compose(new THREE.Vector3(...p), this.q, new THREE.Vector3(...s));
    if (parent) this.tmp.premultiply(parent);
    return this.add(geo, color, this.tmp);
  }

  get count() {
    return this.parts.length;
  }

  build(material: THREE.Material): THREE.Mesh | null {
    if (!this.parts.length) return null;
    const merged = mergeGeometries(this.parts, false);
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    if (!merged) return null;
    merged.computeBoundingSphere();
    const m = new THREE.Mesh(merged, material);
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    return m;
  }
}

/** 자주 쓰는 기본 도형(공유) */
export const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
  cyl8: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  cyl12: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
  cone4: new THREE.ConeGeometry(0.5, 1, 4),
  cone6: new THREE.ConeGeometry(0.5, 1, 6),
  cone8: new THREE.ConeGeometry(0.5, 1, 8),
  sphere: new THREE.IcosahedronGeometry(0.5, 1),
  sphereLo: new THREE.IcosahedronGeometry(0.5, 0),
  torus: new THREE.TorusGeometry(0.5, 0.12, 5, 14),
};

/** 평면 다각형을 z축 방향으로 밀어 만든 기둥(지붕 단면 등). depth 가운데 정렬 */
export function prism(points: Array<[number, number]>, depth: number) {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, -depth / 2);
  return g;
}

export function matrixOf(x: number, y: number, z: number, rotY: number, scale = 1) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY),
    new THREE.Vector3(scale, scale, scale),
  );
}
