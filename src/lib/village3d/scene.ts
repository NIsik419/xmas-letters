import * as THREE from "three";
import type { Shop } from "@/config/shops";
import type { Lang } from "@/i18n/config";
import { dict } from "@/i18n/dict";
import { brandBaseline, clamp, easeInOutCubic, FrameGovernor, QUALITY, STORY } from "./policy";
import { CAPTION_FONT, labelTexture, radialTexture } from "./textures";

/**
 * 로우폴리 크리스마스 마을. 외부 모델·텍스처 없이 전부 코드로 만듭니다.
 * 좌표: 길이 z축을 따라 뻗고(+z가 카메라 쪽), 광장 트리는 (0,0,-5), 시계탑 우체국은 길 끝(0,0,-17).
 */

export type TargetId = `shop:${string}` | "tree" | "post";

export type VillageOptions = {
  shops: Shop[];
  lang: Lang;
  reducedMotion: boolean;
  initialLevel: number;
  /** 강제 모드(?3d=1)에서는 느려도 2.5D로 내려가지 않음 */
  allowFallback: boolean;
  onTarget: (id: TargetId) => void;
  onFallback: () => void;
  onQuality?: (level: number) => void;
};

export type VillageController = {
  focus: (id: TargetId) => void;
  home: () => void;
  capture: () => Promise<Blob>;
  /** 테스트·접근성용: 대상의 화면 좌표(CSS px) */
  project: (id: TargetId) => { x: number; y: number } | null;
  targets: () => TargetId[];
  dispose: () => void;
};

type Pose = { pos: THREE.Vector3; look: THREE.Vector3 };

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const HOME: Pose = { pos: V(0, 6.8, 28), look: V(0, 3.9, -6) };
/** 가로 화면(데스크톱)에서는 조금 더 뒤·위에서 내려다봐 지붕이 화면을 덮지 않게 */
const HOME_WIDE: Pose = { pos: V(0, 10.5, 38), look: V(0, 4.2, -6) };
const INTRO: Pose = { pos: V(0, 17, 54), look: V(0, 3, -10) };
const TREE_Z = -5;
const POST_Z = -17;

const BULB_COLORS = ["#ffcf70", "#ff6b5f", "#7fe0a8", "#8fb6ff", "#ffe7b0", "#ff9fc4"].map((c) => new THREE.Color(c));

function rand(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function createVillage(canvas: HTMLCanvasElement, opts: VillageOptions): VillageController {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "default" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  const SKY = new THREE.Color("#0c1534");
  scene.background = SKY;
  scene.fog = new THREE.FogExp2("#1b2752", 0.026);

  const camera = new THREE.PerspectiveCamera(58, 9 / 16, 0.1, 220);
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);

  // ---------- 공용 재질·텍스처 ----------
  const glowTex = track(radialTexture("rgba(255,214,140,1)", "rgba(255,190,90,0)"));
  const softTex = track(radialTexture("rgba(255,255,255,1)", "rgba(255,255,255,0)", 32));
  const smokeTex = track(radialTexture("rgba(220,226,245,0.9)", "rgba(220,226,245,0)"));
  const lambert = (color: string, extra: THREE.MeshLambertMaterialParameters = {}) =>
    track(new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra }));
  const basic = (color: string | THREE.Color, extra: THREE.MeshBasicMaterialParameters = {}) =>
    track(new THREE.MeshBasicMaterial({ color, ...extra }));
  const snowMat = lambert("#f2f6ff");
  const windowMat = basic("#ffc766");
  const doorMat = lambert("#3b2418");
  const trunkMat = lambert("#6b4329");
  const glowMat = track(
    new THREE.SpriteMaterial({ map: glowTex, color: "#ffc970", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 }),
  );

  // ---------- 빛 ----------
  scene.add(new THREE.HemisphereLight("#7d8fd6", "#3a3550", 1.1));
  const moon = new THREE.DirectionalLight("#c3cfff", 0.9);
  moon.position.set(-8, 16, 10);
  scene.add(moon);
  const treeLight = new THREE.PointLight("#ffb04a", 60, 22, 1.6);
  treeLight.position.set(0, 4, 1.5);
  scene.add(treeLight);

  // ---------- 하늘: 별과 달 ----------
  {
    const n = 260;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = rand(i + 1) * Math.PI * 2;
      const ph = 0.08 + rand(i + 99) * 0.9;
      const r = 150;
      pos[i * 3] = Math.cos(th) * Math.cos(ph) * r;
      pos[i * 3 + 1] = Math.sin(ph) * r * 0.7 + 10;
      pos[i * 3 + 2] = Math.sin(th) * Math.cos(ph) * r - 30;
    }
    const g = track(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const m = track(new THREE.PointsMaterial({ color: "#fff6d8", size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 }));
    scene.add(new THREE.Points(g, m));
    const moonSprite = new THREE.Mesh(track(new THREE.CircleGeometry(1, 40)), basic("#fff1c2", { fog: false }));
    moonSprite.position.set(34, 44, -120);
    moonSprite.scale.setScalar(5.5);
    moonSprite.lookAt(0, 5, 30);
    scene.add(moonSprite);
    const halo = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: glowTex, color: "#b9c4ff", fog: false, transparent: true, opacity: 0.35, depthWrite: false })));
    halo.position.copy(moonSprite.position);
    halo.scale.setScalar(34);
    scene.add(halo);
  }

  // ---------- 땅과 길 ----------
  {
    const g = track(new THREE.PlaneGeometry(160, 160, 48, 48));
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const nearRoad = Math.abs(x) < 9 && z > -24 && z < 44;
      const bump = nearRoad ? 0 : (rand(i) - 0.5) * 0.5 + Math.max(0, Math.abs(x) - 22) * 0.06;
      p.setY(i, bump);
    }
    g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, lambert("#dfe7fb")));
    const road = track(new THREE.PlaneGeometry(5.4, 64));
    road.rotateX(-Math.PI / 2);
    const roadMesh = new THREE.Mesh(road, lambert("#b9c6ea"));
    roadMesh.position.set(0, 0.02, 12);
    scene.add(roadMesh);
    const plaza = track(new THREE.CircleGeometry(6.5, 24));
    plaza.rotateX(-Math.PI / 2);
    const plazaMesh = new THREE.Mesh(plaza, lambert("#c7d2f0"));
    plazaMesh.position.set(0, 0.03, TREE_Z);
    scene.add(plazaMesh);
  }

  // ---------- 먼 산과 숲 ----------
  {
    const coneG = track(new THREE.ConeGeometry(1, 1, 6));
    const hillMat = lambert("#26346a", { fog: true });
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(coneG, hillMat);
      const x = -70 + i * 17 + rand(i) * 6;
      m.position.set(x, 0, -70 - rand(i + 5) * 20);
      m.scale.set(16 + rand(i + 1) * 10, 18 + rand(i + 2) * 14, 16);
      scene.add(m);
    }
    // 작은 전나무 숲(인스턴싱)
    const trees: THREE.Vector3[] = [];
    for (let i = 0; trees.length < 70 && i < 400; i++) {
      const x = (rand(i * 3) - 0.5) * 90;
      const z = -40 + rand(i * 3 + 1) * 70;
      if (Math.abs(x) < 12 && z > -26) continue; // 마을 안쪽은 비움
      trees.push(V(x, 0, z));
    }
    const leafG = track(new THREE.ConeGeometry(1, 2.2, 7));
    const leafI = new THREE.InstancedMesh(leafG, lambert("#215c44"), trees.length * 2);
    const capI = new THREE.InstancedMesh(track(new THREE.ConeGeometry(0.55, 0.9, 7)), snowMat, trees.length);
    const mtx = new THREE.Matrix4();
    trees.forEach((t, i) => {
      const s = 0.9 + rand(i + 7) * 1.1;
      mtx.compose(V(t.x, 1.1 * s, t.z), new THREE.Quaternion(), V(s, s, s));
      leafI.setMatrixAt(i * 2, mtx);
      mtx.compose(V(t.x, 2.2 * s, t.z), new THREE.Quaternion(), V(s * 0.75, s * 0.8, s * 0.75));
      leafI.setMatrixAt(i * 2 + 1, mtx);
      mtx.compose(V(t.x, 3.0 * s, t.z), new THREE.Quaternion(), V(s, s, s));
      capI.setMatrixAt(i, mtx);
    });
    scene.add(leafI, capI);
  }

  // ---------- 클릭 대상 ----------
  const hitMeshes: THREE.Object3D[] = [];
  const anchors = new Map<TargetId, { center: THREE.Vector3; view: Pose }>();
  const chimneys: THREE.Vector3[] = [];
  const eaves: Array<[THREE.Vector3, THREE.Vector3]> = [];

  function markHit(obj: THREE.Object3D, id: TargetId) {
    obj.traverse((o) => {
      o.userData.target = id;
      if ((o as THREE.Mesh).isMesh) hitMeshes.push(o);
    });
  }

  type HouseSpec = { w: number; d: number; h: number; wall: string; roof: string; label: string; chimney?: boolean };

  function makeHouse(spec: HouseSpec) {
    const { w, d, h } = spec;
    const g = new THREE.Group();
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), lambert(spec.wall));
    body.position.y = h / 2;
    g.add(body);
    // 박공지붕(앞쪽이 삼각형)
    const roofH = w * 0.55;
    const ov = 0.35;
    const tri = new THREE.Shape();
    tri.moveTo(-w / 2 - ov, 0);
    tri.lineTo(w / 2 + ov, 0);
    tri.lineTo(0, roofH);
    tri.closePath();
    const roofG = track(new THREE.ExtrudeGeometry(tri, { depth: d + ov * 2, bevelEnabled: false }));
    roofG.translate(0, h, -(d + ov * 2) / 2);
    g.add(new THREE.Mesh(roofG, lambert(spec.roof)));
    // 지붕 눈(셰브런)
    const snow = new THREE.Shape();
    snow.moveTo(-w / 2 - ov - 0.08, -0.04);
    snow.lineTo(0, roofH + 0.12);
    snow.lineTo(w / 2 + ov + 0.08, -0.04);
    snow.lineTo(w / 2 + ov - 0.35, -0.04);
    snow.lineTo(0, roofH - 0.32);
    snow.lineTo(-w / 2 - ov + 0.35, -0.04);
    snow.closePath();
    const snowG = track(new THREE.ExtrudeGeometry(snow, { depth: d + ov * 2 + 0.1, bevelEnabled: false }));
    snowG.translate(0, h, -(d + ov * 2 + 0.1) / 2);
    g.add(new THREE.Mesh(snowG, snowMat));
    // 문과 창
    const door = new THREE.Mesh(track(new THREE.PlaneGeometry(0.9, 1.6)), doorMat);
    door.position.set(0, 0.8, d / 2 + 0.01);
    g.add(door);
    const winG = track(new THREE.PlaneGeometry(0.8, 0.7));
    const wins: THREE.Vector3[] = [V(-w / 2 + 0.75, h * 0.55, d / 2 + 0.01), V(w / 2 - 0.75, h * 0.55, d / 2 + 0.01), V(0, h + roofH * 0.38, d / 2 + ov + 0.01)];
    for (const p of wins) {
      const m = new THREE.Mesh(winG, windowMat);
      m.position.copy(p);
      g.add(m);
      const s = new THREE.Sprite(glowMat);
      s.position.copy(p).add(V(0, 0, 0.25));
      s.scale.setScalar(1.6);
      g.add(s);
    }
    // 옆면 창
    for (const side of [-1, 1]) {
      const m = new THREE.Mesh(winG, windowMat);
      m.position.set((w / 2 + 0.01) * side, h * 0.55, 0);
      m.rotation.y = (Math.PI / 2) * side;
      g.add(m);
    }
    // 간판
    const lt = labelTexture(spec.label);
    track(lt.texture);
    const sh = 0.55;
    const sign = new THREE.Mesh(track(new THREE.PlaneGeometry(sh * lt.aspect, sh)), basic("#ffffff", { map: lt.texture, transparent: true, toneMapped: false }));
    sign.position.set(0, 1.95, d / 2 + 0.03);
    g.add(sign);
    // 굴뚝
    if (spec.chimney !== false) {
      const ch = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 1.1, 0.5)), lambert("#5b3a3a"));
      ch.position.set(w * 0.22, h + roofH * 0.6, -d * 0.15);
      g.add(ch);
      const cap = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.14, 0.62)), snowMat);
      cap.position.set(w * 0.22, h + roofH * 0.6 + 0.6, -d * 0.15);
      g.add(cap);
      g.userData.chimney = V(w * 0.22, h + roofH * 0.6 + 0.7, -d * 0.15);
    }
    g.userData.eave = [V(-w / 2 - ov, h + 0.05, d / 2 + ov), V(w / 2 + ov, h + 0.05, d / 2 + ov)];
    return g;
  }

  // 가게: 길 양쪽 3곳씩
  const slots: Array<{ x: number; z: number; face: 1 | -1 }> = [
    { x: -5.6, z: 14, face: 1 },
    { x: 5.6, z: 14, face: -1 },
    { x: -5.8, z: 6.5, face: 1 },
    { x: 5.8, z: 6.5, face: -1 },
    { x: -6.4, z: -1, face: 1 },
    { x: 6.4, z: -1, face: -1 },
  ];
  opts.shops.slice(0, slots.length).forEach((shop, i) => {
    const s = slots[i];
    const house = makeHouse({ w: 4.2, d: 3.6, h: 2.9, wall: shop.wall, roof: shop.roof, label: shop.name[opts.lang] });
    house.position.set(s.x, 0, s.z);
    house.rotation.y = (Math.PI / 2) * s.face; // 앞면(+z)이 길을 보도록
    house.updateMatrixWorld(true);
    scene.add(house);
    const id = `shop:${shop.id}` as TargetId;
    markHit(house, id);
    if (house.userData.chimney) chimneys.push((house.userData.chimney as THREE.Vector3).clone().applyMatrix4(house.matrixWorld));
    const [a, b] = house.userData.eave as [THREE.Vector3, THREE.Vector3];
    eaves.push([a.clone().applyMatrix4(house.matrixWorld), b.clone().applyMatrix4(house.matrixWorld)]);
    const center = V(s.x, 2.2, s.z);
    // 아래쪽 패널에 가리지 않도록 건물이 화면 위쪽에 오게(시선을 건물 아래로) 잡습니다.
    anchors.set(id, { center, view: { pos: V(s.x + s.face * 11, 4.6, s.z + 4.5), look: V(s.x + s.face * 0.5, -1.4, s.z) } });
  });

  // 우체국(길 끝, 조금 더 큼)
  {
    const post = makeHouse({ w: 6.4, d: 4.4, h: 3.8, wall: "#f4e3c8", roof: "#b52f2f", label: dict[opts.lang].site.name });
    post.position.set(0, 0, POST_Z);
    post.updateMatrixWorld(true);
    // 빨간 우체통
    const box = new THREE.Mesh(track(new THREE.CylinderGeometry(0.35, 0.35, 1.1, 10)), lambert("#d64545"));
    box.position.set(2.4, 0.55, 2.7);
    post.add(box);
    const boxCap = new THREE.Mesh(track(new THREE.SphereGeometry(0.36, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)), snowMat);
    boxCap.position.set(2.4, 1.1, 2.7);
    post.add(boxCap);
    // 시계탑(트리 너머로 보이도록 높게)
    const tw = 2.6;
    const towerH = 8.8;
    const tz = 4.4 / 2 - tw / 2 - 0.2;
    const tower = new THREE.Mesh(track(new THREE.BoxGeometry(tw, towerH, tw)), lambert("#efd9b8"));
    tower.position.set(0, 3.8 + towerH / 2, tz);
    post.add(tower);
    const tRoof = new THREE.Mesh(track(new THREE.ConeGeometry(2.1, 2.6, 4)), lambert("#b52f2f"));
    tRoof.rotation.y = Math.PI / 4;
    tRoof.position.set(0, 3.8 + towerH + 1.3, tz);
    post.add(tRoof);
    const tSnow = new THREE.Mesh(track(new THREE.ConeGeometry(1.05, 1.3, 4)), snowMat);
    tSnow.rotation.y = Math.PI / 4;
    tSnow.position.set(0, 3.8 + towerH + 2.0, tz);
    post.add(tSnow);
    const clockFace = new THREE.Mesh(track(new THREE.CircleGeometry(0.85, 24)), basic("#fff3d0"));
    clockFace.position.set(0, 3.8 + towerH - 2.6, tz + tw / 2 + 0.02);
    post.add(clockFace);
    const handMat = basic("#3b2418");
    const h1 = new THREE.Mesh(track(new THREE.PlaneGeometry(0.09, 0.62)), handMat);
    h1.position.set(0, 3.8 + towerH - 2.6 + 0.26, tz + tw / 2 + 0.03);
    const h2 = new THREE.Mesh(track(new THREE.PlaneGeometry(0.07, 0.5)), handMat);
    h2.rotation.z = -Math.PI / 2.4;
    h2.position.set(0.2, 3.8 + towerH - 2.6 + 0.08, tz + tw / 2 + 0.03);
    post.add(h1, h2);
    const towerGlow = new THREE.Sprite(glowMat);
    towerGlow.position.set(0, 3.8 + towerH - 2.6, tz + tw / 2 + 0.4);
    towerGlow.scale.setScalar(3.4);
    post.add(towerGlow);
    const tl = labelTexture(dict[opts.lang].site.name, "#b52f2f", "#fff6e5");
    track(tl.texture);
    const tSign = new THREE.Mesh(track(new THREE.PlaneGeometry(0.8 * tl.aspect, 0.8)), basic("#ffffff", { map: tl.texture, transparent: true, toneMapped: false }));
    tSign.position.set(0, 3.8 + towerH - 0.8, tz + tw / 2 + 0.05);
    post.add(tSign);
    post.updateMatrixWorld(true);
    scene.add(post);
    markHit(post, "post");
    chimneys.push((post.userData.chimney as THREE.Vector3).clone().applyMatrix4(post.matrixWorld));
    const [a, b] = post.userData.eave as [THREE.Vector3, THREE.Vector3];
    eaves.push([a.clone().applyMatrix4(post.matrixWorld), b.clone().applyMatrix4(post.matrixWorld)]);
    anchors.set("post", { center: V(0, 11.6, POST_Z + 2), view: { pos: V(4.5, 7.5, TREE_Z - 1), look: V(0, 3, POST_Z) } });
  }

  // 광장 큰 트리
  const ornamentPositions: THREE.Vector3[] = [];
  {
    const tree = new THREE.Group();
    tree.position.set(0, 0, TREE_Z);
    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.6, 1.4, 8)), trunkMat);
    trunk.position.y = 0.7;
    tree.add(trunk);
    const tiers = [
      { r: 3.4, h: 3.4, y: 2.6 },
      { r: 2.7, h: 3.0, y: 4.5 },
      { r: 2.0, h: 2.6, y: 6.2 },
      { r: 1.25, h: 2.0, y: 7.7 },
    ];
    const leafMat = lambert("#2a7d55");
    tiers.forEach((t, i) => {
      const cone = new THREE.Mesh(track(new THREE.ConeGeometry(t.r, t.h, 9)), leafMat);
      cone.position.y = t.y;
      cone.rotation.y = i * 0.35;
      tree.add(cone);
      // 가지 끝 눈
      const rim = new THREE.Mesh(track(new THREE.TorusGeometry(t.r * 0.92, 0.12, 4, 18)), snowMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = t.y - t.h / 2 + 0.12;
      tree.add(rim);
    });
    // 꼭대기 별
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.75 : 0.32;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      if (i === 0) star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    star.closePath();
    const starG = track(new THREE.ExtrudeGeometry(star, { depth: 0.18, bevelEnabled: false }));
    starG.translate(0, 0, -0.09);
    const starMesh = new THREE.Mesh(starG, basic("#ffd572"));
    starMesh.position.y = 9.25;
    tree.add(starMesh);
    const starGlow = new THREE.Sprite(glowMat);
    starGlow.position.y = 9.25;
    starGlow.scale.setScalar(5);
    tree.add(starGlow);
    tree.userData.star = starMesh;
    // 오너먼트 자리: 원뿔 표면을 따라 나선
    for (let i = 0; i < 64; i++) {
      const t = i / 64;
      const y = 1.6 + t * 6.6;
      const r = 3.3 * (1 - t) + 0.35;
      const a = i * 2.4;
      ornamentPositions.push(V(Math.cos(a) * r, y, Math.sin(a) * r).add(tree.position));
    }
    scene.add(tree);
    markHit(tree, "tree");
    anchors.set("tree", { center: V(0, 5, TREE_Z), view: { pos: V(0, 7, TREE_Z + 21), look: V(0, 0.6, TREE_Z) } });
    (scene.userData as { starMesh?: THREE.Mesh }).starMesh = starMesh;
  }

  // 가로등
  const lampZ = [19, 10.5, 2.5];
  const lampPositions: THREE.Vector3[] = [];
  {
    const poleG = track(new THREE.CylinderGeometry(0.07, 0.1, 3.4, 6));
    const poles = new THREE.InstancedMesh(poleG, lambert("#2b2f45"), lampZ.length * 2);
    const headG = track(new THREE.SphereGeometry(0.22, 10, 8));
    const heads = new THREE.InstancedMesh(headG, basic("#ffe7b0"), lampZ.length * 2);
    const m = new THREE.Matrix4();
    let k = 0;
    for (const z of lampZ) {
      for (const x of [-3.1, 3.1]) {
        m.makeTranslation(x, 1.7, z);
        poles.setMatrixAt(k, m);
        m.makeTranslation(x, 3.5, z);
        heads.setMatrixAt(k, m);
        lampPositions.push(V(x, 3.5, z));
        const s = new THREE.Sprite(glowMat);
        s.position.set(x, 3.5, z);
        s.scale.setScalar(3.2);
        scene.add(s);
        k++;
      }
    }
    scene.add(poles, heads);
    const lampLight = new THREE.PointLight("#ffc770", 18, 12, 1.8);
    lampLight.position.set(0, 3.2, 10);
    scene.add(lampLight);
  }

  // 전구줄: 가로등 사이(길 건너편으로) + 가게 처마
  const bulbPoints: THREE.Vector3[] = [];
  {
    const wireMat = track(new THREE.LineBasicMaterial({ color: "#1f2435" }));
    const addCatenary = (a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const p = a.clone().lerp(b, t);
        p.y -= Math.sin(t * Math.PI) * sag;
        pts.push(p);
        if (i > 0 && i < n) bulbPoints.push(p.clone().add(V(0, -0.1, 0)));
      }
      const g = track(new THREE.BufferGeometry().setFromPoints(pts));
      scene.add(new THREE.Line(g, wireMat));
    };
    for (const z of lampZ.slice(1)) addCatenary(V(-3.1, 3.35, z), V(3.1, 3.35, z), 0.6, 12);
    for (let i = 0; i < lampZ.length - 1; i++) {
      for (const x of [-3.1, 3.1]) addCatenary(V(x, 3.35, lampZ[i]), V(x, 3.35, lampZ[i + 1]), 0.45, 12);
    }
    for (const [a, b] of eaves) addCatenary(a, b, 0.3, 10);
  }
  // 트리 오너먼트 + 전구를 하나의 인스턴스 메시로
  const lightPoints = [...ornamentPositions, ...bulbPoints];
  const bulbG = track(new THREE.SphereGeometry(1, 8, 6));
  const bulbs = new THREE.InstancedMesh(bulbG, basic("#ffffff"), lightPoints.length);
  const bulbBase: THREE.Color[] = [];
  const bulbPhase: number[] = [];
  {
    const m = new THREE.Matrix4();
    lightPoints.forEach((p, i) => {
      const isOrn = i < ornamentPositions.length;
      const s = isOrn ? 0.2 : 0.085;
      m.compose(p, new THREE.Quaternion(), V(s, s, s));
      bulbs.setMatrixAt(i, m);
      const c = BULB_COLORS[(i * 7) % BULB_COLORS.length].clone();
      bulbBase.push(c);
      bulbPhase.push(rand(i + 3) * Math.PI * 2);
      bulbs.setColorAt(i, c);
    });
    // 트리 오너먼트는 항상 보이고, 전구줄은 품질에 따라 개수를 줄입니다(앞쪽부터 유지)
    scene.add(bulbs);
  }

  // 굴뚝 연기
  const puffs: Array<{ sprite: THREE.Sprite; base: THREE.Vector3; t: number; speed: number }> = [];
  for (const c of chimneys) {
    for (let i = 0; i < 8; i++) {
      const mat = track(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 }));
      const s = new THREE.Sprite(mat);
      scene.add(s);
      puffs.push({ sprite: s, base: c.clone(), t: i / 8, speed: 0.16 + rand(i + c.x) * 0.06 });
    }
  }

  // 눈
  const MAX_SNOW = QUALITY[QUALITY.length - 1].snow;
  const snowPos = new Float32Array(MAX_SNOW * 3);
  const snowVel = new Float32Array(MAX_SNOW);
  const BOX = { x: 20, yTop: 18, zMin: -26, zMax: 34 };
  for (let i = 0; i < MAX_SNOW; i++) {
    snowPos[i * 3] = (rand(i) - 0.5) * BOX.x * 2;
    snowPos[i * 3 + 1] = rand(i + 1000) * BOX.yTop;
    snowPos[i * 3 + 2] = BOX.zMin + rand(i + 2000) * (BOX.zMax - BOX.zMin);
    snowVel[i] = 0.6 + rand(i + 3000) * 0.9;
  }
  const snowGeo = track(new THREE.BufferGeometry());
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
  const snowPts = new THREE.Points(
    snowGeo,
    track(new THREE.PointsMaterial({ color: "#ffffff", size: 0.24, map: softTex, transparent: true, depthWrite: false, opacity: 0.95 })),
  );
  snowPts.frustumCulled = false;
  scene.add(snowPts);

  // ---------- 품질 ----------
  const governor = new FrameGovernor(opts.initialLevel);
  function applyQuality(level: number) {
    const q = QUALITY[level];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pixelRatio));
    snowGeo.setDrawRange(0, opts.reducedMotion ? Math.min(q.snow, 300) : q.snow);
    bulbs.count = ornamentPositions.length + Math.min(bulbPoints.length, q.bulbs);
    puffs.forEach((p, i) => (p.sprite.visible = i % 8 < q.smoke));
    resize();
    opts.onQuality?.(level);
  }

  // ---------- 크기 ----------
  let viewW = 1;
  let viewH = 1;
  function fovFor(aspect: number) {
    // 세로 화면은 넓게, 가로 화면은 좁게(같은 마을이 비슷한 크기로 보이도록)
    return aspect >= 1 ? 44 : clamp(60 - (aspect - 0.46) * 24, 50, 62);
  }
  function resize() {
    const parent = canvas.parentElement;
    if (!parent) return;
    viewW = Math.max(1, parent.clientWidth);
    viewH = Math.max(1, parent.clientHeight);
    renderer.setSize(viewW, viewH, false);
    camera.aspect = viewW / viewH;
    camera.fov = fovFor(camera.aspect);
    camera.updateProjectionMatrix();
    onAspect?.();
  }
  let onAspect: (() => void) | null = null;
  const ro = new ResizeObserver(() => resize());
  if (canvas.parentElement) ro.observe(canvas.parentElement);

  resize();

  // ---------- 카메라 ----------
  const homePose = () => (camera.aspect >= 1 ? HOME_WIDE : HOME);
  const startHome = homePose();
  const cur: Pose = opts.reducedMotion ? { pos: startHome.pos.clone(), look: startHome.look.clone() } : { pos: INTRO.pos.clone(), look: INTRO.look.clone() };
  let from: Pose = { pos: cur.pos.clone(), look: cur.look.clone() };
  let to: Pose = { pos: startHome.pos.clone(), look: startHome.look.clone() };
  let tweenT = opts.reducedMotion ? 1 : 0;
  let tweenDur = 2.6;
  let focused: TargetId | null = null;
  let yaw = 0;
  let pitch = 0;
  let yawGoal = 0;
  let pitchGoal = 0;

  function goTo(p: Pose, dur: number) {
    from = { pos: cur.pos.clone(), look: cur.look.clone() };
    to = { pos: p.pos.clone(), look: p.look.clone() };
    tweenT = 0;
    tweenDur = opts.reducedMotion ? 0.0001 : dur;
  }

  let lastWide = camera.aspect >= 1;
  onAspect = () => {
    const wide = camera.aspect >= 1;
    if (wide !== lastWide && !focused) {
      lastWide = wide;
      goTo(homePose(), 0.6);
    }
    lastWide = wide;
  };

  function focus(id: TargetId) {
    const a = anchors.get(id);
    if (!a) return;
    focused = id;
    yawGoal = 0;
    pitchGoal = 0;
    goTo(a.view, 1.1);
  }
  function home() {
    focused = null;
    goTo(homePose(), 1.1);
  }

  // ---------- 입력: 드래그로 둘러보기, 탭으로 대상 열기 ----------
  const raycaster = new THREE.Raycaster();
  let down: { x: number; y: number; t: number; yaw: number; pitch: number; id: number } | null = null;
  function onDown(e: PointerEvent) {
    down = { x: e.clientX, y: e.clientY, t: performance.now(), yaw: yawGoal, pitch: pitchGoal, id: e.pointerId };
    canvas.setPointerCapture?.(e.pointerId);
  }
  function onMove(e: PointerEvent) {
    if (!down || e.pointerId !== down.id || focused) return;
    const dx = (e.clientX - down.x) / viewW;
    const dy = (e.clientY - down.y) / viewH;
    yawGoal = clamp(down.yaw + dx * 1.2, -0.3, 0.3);
    pitchGoal = clamp(down.pitch + dy * 0.6, -0.1, 0.16);
  }
  function onUp(e: PointerEvent) {
    if (!down || e.pointerId !== down.id) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const quick = performance.now() - down.t < 500;
    down = null;
    if (moved > 10 || !quick) return;
    const rect = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(hitMeshes, false)[0];
    const id = hit?.object.userData.target as TargetId | undefined;
    if (id) {
      focus(id);
      opts.onTarget(id);
    }
  }
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", () => (down = null));

  // ---------- 루프 ----------
  const timer = new THREE.Timer();
  let elapsed = 0;
  let raf = 0;
  let disposed = false;
  let fellBack = false;
  const tmpColor = new THREE.Color();
  const starMesh = (scene.userData as { starMesh?: THREE.Mesh }).starMesh;

  function update(dt: number) {
    elapsed += dt;
    // 카메라 이동
    if (tweenT < 1) {
      tweenT = Math.min(1, tweenT + dt / tweenDur);
      const k = easeInOutCubic(tweenT);
      cur.pos.lerpVectors(from.pos, to.pos, k);
      cur.look.lerpVectors(from.look, to.look, k);
    }
    yaw += (yawGoal - yaw) * Math.min(1, dt * 6);
    pitch += (pitchGoal - pitch) * Math.min(1, dt * 6);
    const sway = opts.reducedMotion ? 0 : 1;
    camera.position.copy(cur.pos);
    camera.position.y += Math.sin(elapsed * 0.6) * 0.06 * sway;
    camera.lookAt(cur.look);
    camera.rotateY(-yaw + Math.sin(elapsed * 0.35) * 0.012 * sway);
    camera.rotateX(-pitch + Math.sin(elapsed * 0.5) * 0.006 * sway);

    // 눈
    const n = snowGeo.drawRange.count;
    const fall = opts.reducedMotion ? 0.35 : 1;
    for (let i = 0; i < n; i++) {
      const j = i * 3;
      snowPos[j + 1] -= snowVel[i] * dt * fall;
      snowPos[j] += Math.sin(elapsed * 0.8 + i) * dt * 0.25 * fall;
      if (snowPos[j + 1] < 0) {
        snowPos[j + 1] = BOX.yTop;
        snowPos[j] = (rand(i + elapsed) - 0.5) * BOX.x * 2;
      }
    }
    (snowGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    // 전구 깜빡임
    for (let i = 0; i < bulbs.count; i++) {
      const b = 0.55 + 0.45 * Math.max(0, Math.sin(elapsed * 2.2 + bulbPhase[i]));
      tmpColor.copy(bulbBase[i]).multiplyScalar(b);
      bulbs.setColorAt(i, tmpColor);
    }
    if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
    if (starMesh) starMesh.rotation.y = elapsed * 0.6;
    treeLight.intensity = 55 + Math.sin(elapsed * 3) * 6;

    // 연기
    for (const p of puffs) {
      if (!p.sprite.visible) continue;
      p.t = (p.t + dt * p.speed) % 1;
      const t = p.t;
      p.sprite.position.set(p.base.x + Math.sin(t * 4 + p.base.z) * 0.3 + t * 0.8, p.base.y + t * 3.2, p.base.z);
      p.sprite.scale.setScalar(0.4 + t * 1.2);
      (p.sprite.material as THREE.SpriteMaterial).opacity = Math.sin(t * Math.PI) * 0.22;
    }
  }

  function frame() {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    timer.update();
    if (document.hidden) return;
    const dt = Math.min(timer.getDelta(), 0.1);
    update(dt);
    renderer.render(scene, camera);
    const ev = governor.tick(dt);
    if (ev === "down" || ev === "up") applyQuality(governor.level);
    if (ev === "fallback" && opts.allowFallback && !fellBack) {
      fellBack = true;
      opts.onFallback();
    }
  }

  resize();
  applyQuality(governor.level);
  frame();

  // ---------- 캡처(9:16, 인스타 스토리) ----------
  async function capture(): Promise<Blob> {
    const prevAspect = camera.aspect;
    const prevFov = camera.fov;
    const prevRatio = renderer.getPixelRatio();
    renderer.setPixelRatio(1);
    renderer.setSize(STORY.width / 2, STORY.height / 2, false);
    camera.aspect = 9 / 16;
    camera.fov = fovFor(camera.aspect);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    const out = document.createElement("canvas");
    out.width = STORY.width;
    out.height = STORY.height;
    const g = out.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(renderer.domElement, 0, 0, STORY.width, STORY.height);
    // 원래 크기로 복구
    renderer.setPixelRatio(prevRatio);
    camera.aspect = prevAspect;
    camera.fov = prevFov;
    resize();
    renderer.render(scene, camera);
    // 아래쪽 살짝 어둡게 + 서비스명
    const grad = g.createLinearGradient(0, STORY.height * 0.62, 0, STORY.height);
    grad.addColorStop(0, "rgba(7,11,29,0)");
    grad.addColorStop(1, "rgba(7,11,29,0.55)");
    g.fillStyle = grad;
    g.fillRect(0, STORY.height * 0.62, STORY.width, STORY.height * 0.38);
    const y = brandBaseline();
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.shadowColor = "rgba(0,0,0,0.45)";
    g.shadowBlur = 12;
    g.fillStyle = "#ffe7b0";
    g.font = `700 40px ${CAPTION_FONT}`;
    g.fillText(`✦ ${dict[opts.lang].site.name}`, STORY.width / 2, y);
    g.shadowBlur = 0;
    g.fillStyle = "rgba(255,246,229,0.75)";
    g.font = `500 26px ${CAPTION_FONT}`;
    g.fillText(dict[opts.lang].v3d.caption, STORY.width / 2, y + 42);
    return await new Promise<Blob>((resolve, reject) =>
      out.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"),
    );
  }

  function project(id: TargetId) {
    const a = anchors.get(id);
    if (!a) return null;
    const v = a.center.clone().project(camera);
    if (v.z > 1) return null;
    const rect = canvas.getBoundingClientRect();
    return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((1 - v.y) / 2) * rect.height };
  }

  function dispose() {
    disposed = true;
    cancelAnimationFrame(raf);
    ro.disconnect();
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("pointerup", onUp);
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
    });
    disposables.forEach((d) => d.dispose());
    renderer.dispose();
  }

  return { focus, home, capture, project, targets: () => [...anchors.keys()], dispose };
}
