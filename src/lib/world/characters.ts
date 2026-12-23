import * as THREE from "three";
import { Batch, G } from "./geo";

/**
 * 사람·산타·순록. 부위(몸통·팔·다리·목도리 꼬리)마다 하나의 메시로 합쳐 드로우콜을 줄이고,
 * 관절(그룹)을 돌려 걷기·손 흔들기를 절차적으로 만듭니다.
 */

export type Rig = {
  root: THREE.Group;
  body: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  scarf?: THREE.Group;
  /** 걷기 위상, 손 흔들기 정도(0~1) */
  phase: number;
  wave: number;
  pose: "none" | "wave" | "cheer" | "peace" | "sit";
  kind: "person" | "santa" | "reindeer";
};

export type PersonLook = {
  coat: string;
  pants: string;
  hat: string;
  hatKind: "beanie" | "top" | "santa" | "bonnet" | "earmuff" | "none";
  scarf?: string;
  skin?: string;
  apron?: boolean;
  beard?: boolean;
  book?: boolean;
  belly?: number;
  scale?: number;
};

let sharedMat: THREE.MeshLambertMaterial | null = null;
export function charMaterial() {
  if (!sharedMat) sharedMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  return sharedMat;
}

function mesh(b: Batch) {
  const m = b.build(charMaterial());
  if (!m) return new THREE.Group();
  m.matrixAutoUpdate = true;
  m.castShadow = true;
  return m;
}

export function makePerson(look: PersonLook): Rig {
  const skin = look.skin ?? "#f2c9a8";
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const belly = look.belly ?? 0;

  // 몸통·머리·모자
  const B = new Batch();
  B.put(G.cyl8, look.coat, [0, 1.12, 0], [0, 0, 0], [0.62 + belly, 0.68, 0.48 + belly]);
  B.put(G.cone8, look.coat, [0, 0.86, 0], [Math.PI, 0, 0], [0.78 + belly, 0.3, 0.6 + belly]); // 코트 자락
  B.put(G.box, "#2b2f45", [0, 0.98, 0], [0, 0, 0], [0.64 + belly, 0.08, 0.5 + belly]); // 허리띠
  if (look.beard || look.hatKind === "santa") B.put(G.box, "#ffd27a", [0, 0.98, 0.25 + belly / 2], [0, 0, 0], [0.16, 0.12, 0.04]);
  if (look.hatKind === "santa") B.put(G.box, "#ffffff", [0, 1.12, 0.24 + belly / 2], [0, 0, 0], [0.1, 0.62, 0.04]);
  if (look.apron) B.put(G.box, "#fdf6ea", [0, 1.0, 0.26], [0.1, 0, 0], [0.48, 0.6, 0.03]);
  for (let i = 0; i < 3; i++) B.put(G.sphereLo, "#ffd27a", [0, 1.3 - i * 0.14, 0.25 + belly / 2], [0, 0, 0], [0.05, 0.05, 0.05]);
  B.put(G.sphere, skin, [0, 1.66, 0], [0, 0, 0], [0.44, 0.46, 0.42]);
  for (const sx of [-1, 1]) B.put(G.sphereLo, "#2b2238", [sx * 0.08, 1.69, 0.19], [0, 0, 0], [0.05, 0.06, 0.04]);
  B.put(G.sphereLo, "#ff9a8a", [-0.12, 1.6, 0.17], [0, 0, 0], [0.07, 0.04, 0.03]);
  B.put(G.sphereLo, "#ff9a8a", [0.12, 1.6, 0.17], [0, 0, 0], [0.07, 0.04, 0.03]);
  B.put(G.sphereLo, skin, [0, 1.64, 0.22], [0, 0, 0], [0.07, 0.07, 0.07]);
  if (look.beard) {
    B.put(G.sphere, "#ffffff", [0, 1.5, 0.12], [0, 0, 0], [0.42, 0.4, 0.3]);
    B.put(G.box, "#ffffff", [0, 1.62, 0.2], [0, 0, 0], [0.24, 0.05, 0.05]);
  }
  switch (look.hatKind) {
    case "beanie":
      B.put(G.sphere, look.hat, [0, 1.8, 0], [0, 0, 0], [0.47, 0.32, 0.47]);
      B.put(G.cyl8, "#fff6e5", [0, 1.76, 0], [0, 0, 0], [0.48, 0.1, 0.48]);
      B.put(G.sphere, "#fff6e5", [0, 2.0, 0], [0, 0, 0], [0.16, 0.16, 0.16]);
      break;
    case "top":
      B.put(G.cyl8, look.hat, [0, 1.98, 0], [0, 0, 0], [0.34, 0.42, 0.34]);
      B.put(G.cyl8, look.hat, [0, 1.8, 0], [0, 0, 0], [0.56, 0.04, 0.56]);
      B.put(G.cyl8, "#d23a3a", [0, 1.84, 0], [0, 0, 0], [0.35, 0.06, 0.35]);
      break;
    case "santa":
      B.put(G.cone8, look.hat, [0.04, 1.98, -0.04], [-0.35, 0, 0.2], [0.46, 0.55, 0.46]);
      B.put(G.cyl8, "#ffffff", [0, 1.8, 0], [0, 0, 0], [0.5, 0.11, 0.5]);
      B.put(G.sphere, "#ffffff", [0.12, 2.16, -0.2], [0, 0, 0], [0.13, 0.13, 0.13]);
      break;
    case "bonnet":
      B.put(G.sphere, look.hat, [0, 1.74, -0.04], [0, 0, 0], [0.5, 0.46, 0.48]);
      B.put(G.box, look.hat, [0, 1.56, 0.12], [0, 0, 0], [0.42, 0.04, 0.04]);
      break;
    case "earmuff":
      for (const sx of [-1, 1]) B.put(G.sphere, look.hat, [sx * 0.23, 1.66, 0], [0, 0, 0], [0.13, 0.15, 0.15]);
      B.put(G.torus, look.hat, [0, 1.7, 0], [0, 0, Math.PI / 2], [0.48, 0.48, 0.4]);
      B.put(G.sphere, "#6b4329", [0, 1.78, -0.03], [0, 0, 0], [0.45, 0.3, 0.43]);
      break;
    default:
      B.put(G.sphere, "#6b4329", [0, 1.76, -0.03], [0, 0, 0], [0.45, 0.32, 0.43]);
  }
  if (look.scarf) B.put(G.torus, look.scarf, [0, 1.46, 0], [Math.PI / 2, 0, 0], [0.42, 0.42, 1.2]);
  if (look.book) B.put(G.box, "#7a2f2f", [0, 1.15, 0.38], [-0.5, 0, 0], [0.42, 0.3, 0.06]);
  const bodyMesh = mesh(B);
  body.add(bodyMesh);

  // 팔(어깨 관절)
  const arm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * (0.36 + belly / 2), 1.38, 0);
    const A = new Batch();
    A.put(G.cyl6, look.coat, [0, -0.25, 0], [0, 0, 0], [0.17, 0.52, 0.17]);
    A.put(G.sphere, look.hatKind === "santa" ? "#2b2f45" : look.scarf ?? "#fff6e5", [0, -0.55, 0], [0, 0, 0], [0.16, 0.16, 0.16]);
    g.add(mesh(A));
    g.rotation.z = side * 0.12;
    return g;
  };
  const armL = arm(-1);
  const armR = arm(1);
  if (look.book) {
    armL.rotation.x = -0.9;
    armR.rotation.x = -0.9;
  }
  body.add(armL, armR);

  // 다리(엉덩이 관절)
  const leg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * 0.13, 0.82, 0);
    const Lg = new Batch();
    Lg.put(G.cyl6, look.pants, [0, -0.36, 0], [0, 0, 0], [0.2, 0.62, 0.2]);
    Lg.put(G.box, "#3b2a22", [0, -0.74, 0.05], [0, 0, 0], [0.22, 0.16, 0.34]);
    if (look.hatKind === "santa") Lg.put(G.cyl6, "#2b2f45", [0, -0.6, 0], [0, 0, 0], [0.23, 0.2, 0.23]);
    g.add(mesh(Lg));
    return g;
  };
  const legL = leg(-1);
  const legR = leg(1);
  root.add(legL, legR);

  // 목도리 꼬리(펄럭임)
  let scarf: THREE.Group | undefined;
  if (look.scarf) {
    scarf = new THREE.Group();
    scarf.position.set(0.1, 1.42, -0.2);
    const Sc = new Batch();
    Sc.put(G.box, look.scarf, [0, -0.24, -0.02], [0, 0, 0], [0.14, 0.48, 0.05]);
    Sc.put(G.box, "#fff6e5", [0, -0.5, -0.02], [0, 0, 0], [0.15, 0.05, 0.055]);
    scarf.add(mesh(Sc));
    body.add(scarf);
  }

  const s = look.scale ?? 1;
  root.scale.setScalar(s);
  return { root, body, armL, armR, legL, legR, scarf, phase: 0, wave: 0, pose: "none", kind: look.hatKind === "santa" ? "santa" : "person" };
}

export function makeReindeer(): Rig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const fur = "#8a5a3c";
  const B = new Batch();
  B.put(G.box, fur, [0, 1.1, 0], [0, 0, 0], [0.6, 0.6, 1.3]);
  B.put(G.box, "#efe3d0", [0, 0.95, 0.2], [0, 0, 0], [0.5, 0.3, 0.8]);
  B.put(G.box, fur, [0, 1.55, 0.6], [-0.7, 0, 0], [0.3, 0.7, 0.3]);
  B.put(G.box, fur, [0, 1.9, 0.85], [0, 0, 0], [0.32, 0.32, 0.5]);
  B.put(G.sphereLo, "#2b2238", [0, 1.88, 1.12], [0, 0, 0], [0.12, 0.12, 0.12]);
  for (const sx of [-1, 1]) {
    B.put(G.sphereLo, "#1a1a24", [sx * 0.12, 1.98, 0.98], [0, 0, 0], [0.06, 0.06, 0.06]);
    B.put(G.box, fur, [sx * 0.22, 2.05, 0.68], [0, 0, sx * 0.6], [0.06, 0.2, 0.12]);
    // 뿔
    B.put(G.cyl6, "#d8c29a", [sx * 0.15, 2.3, 0.72], [0, 0, sx * -0.4], [0.05, 0.5, 0.05]);
    B.put(G.cyl6, "#d8c29a", [sx * 0.3, 2.5, 0.72], [0.5, 0, sx * -1.0], [0.04, 0.32, 0.04]);
    B.put(G.cyl6, "#d8c29a", [sx * 0.2, 2.55, 0.8], [-0.4, 0, sx * -0.2], [0.04, 0.28, 0.04]);
  }
  B.put(G.box, "#efe3d0", [0, 1.25, -0.68], [0.5, 0, 0], [0.18, 0.22, 0.1]);
  B.put(G.torus, "#d23a3a", [0, 1.45, 0.48], [Math.PI / 2 - 0.7, 0, 0], [0.42, 0.42, 0.6]);
  B.put(G.sphere, "#ffd27a", [0, 1.27, 0.62], [0, 0, 0], [0.12, 0.12, 0.12]);
  body.add(mesh(B));
  const legAt = (x: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.85, z);
    const Lg = new Batch();
    Lg.put(G.box, fur, [0, -0.4, 0], [0, 0, 0], [0.13, 0.8, 0.13]);
    Lg.put(G.box, "#3b2a22", [0, -0.82, 0], [0, 0, 0], [0.15, 0.08, 0.17]);
    g.add(mesh(Lg));
    root.add(g);
    return g;
  };
  const legL = legAt(-0.2, 0.45);
  const legR = legAt(0.2, 0.45);
  const armL = legAt(-0.2, -0.45); // 뒷다리를 팔 자리로
  const armR = legAt(0.2, -0.45);
  return { root, body, armL, armR, legL, legR, phase: 0, wave: 0, pose: "none", kind: "reindeer" };
}

/** 걷기·서 있기·포즈 애니메이션. speed: 0(정지)~1(걷기)~1.8(달리기) */
export function animateRig(r: Rig, dt: number, speed: number, t: number) {
  const moving = speed > 0.05;
  r.phase += dt * (moving ? 6 + speed * 4.5 : 0);
  const amp = Math.min(1.3, speed);
  const s = Math.sin(r.phase);
  if (r.kind === "reindeer") {
    r.legL.rotation.x = s * 0.55 * amp;
    r.legR.rotation.x = -s * 0.55 * amp;
    r.armL.rotation.x = -s * 0.55 * amp;
    r.armR.rotation.x = s * 0.55 * amp;
    r.body.position.y = Math.abs(s) * 0.05 * amp;
    r.body.rotation.x = Math.sin(t * 1.5) * 0.02;
    return;
  }
  r.legL.rotation.x = s * 0.7 * amp;
  r.legR.rotation.x = -s * 0.7 * amp;
  r.body.position.y = Math.abs(Math.cos(r.phase)) * 0.07 * amp + (moving ? 0 : Math.sin(t * 2) * 0.012);
  r.body.rotation.x = moving ? 0.06 * amp : 0;
  r.body.rotation.z = moving ? Math.sin(r.phase) * 0.03 * amp : 0;

  // 팔: 걷기 흔들림 + 손 흔들기/포즈
  const swingL = -s * 0.6 * amp;
  const swingR = s * 0.6 * amp;
  const w = r.wave;
  const pose = r.pose;
  if (pose === "cheer") {
    r.armL.rotation.set(0, 0, -2.7 + Math.sin(t * 8) * 0.1);
    r.armR.rotation.set(0, 0, 2.7 - Math.sin(t * 8) * 0.1);
  } else if (pose === "peace") {
    r.armL.rotation.set(swingL * 0.2, 0, -0.12);
    r.armR.rotation.set(-0.3, 0, 2.3);
  } else if (pose === "sit") {
    r.armL.rotation.set(-0.6, 0, -0.2);
    r.armR.rotation.set(-0.6, 0, 0.2);
  } else {
    r.armL.rotation.set(swingL, 0, -0.12);
    const waveZ = 0.12 + w * (2.5 + Math.sin(t * 12) * 0.35);
    r.armR.rotation.set(swingR * (1 - w), 0, waveZ);
  }
  if (pose === "sit") {
    r.legL.rotation.x = -1.4;
    r.legR.rotation.x = -1.4;
    r.body.position.y = -0.45;
  }
  if (r.scarf) {
    // 꼬리는 아래로 늘어졌다가 걸을수록 뒤로 들려 펄럭임
    r.scarf.rotation.x = 0.12 + Math.min(1.3, speed) * 0.75 + Math.sin(t * (moving ? 14 : 3)) * (moving ? 0.22 : 0.05);
    r.scarf.rotation.y = Math.sin(t * 5) * 0.15;
  }
}

export const PLAYER_LOOK: PersonLook = { coat: "#c8433c", pants: "#2f3b66", hat: "#2e7d57", hatKind: "beanie", scarf: "#ffd27a" };
export const SANTA_LOOK: PersonLook = { coat: "#c8332e", pants: "#c8332e", hat: "#c8332e", hatKind: "santa", beard: true, belly: 0.22, skin: "#f5d0b5", scale: 1.08 };
export const VILLAGER_LOOKS: PersonLook[] = [
  { coat: "#3f6fb5", pants: "#3b2f4a", hat: "#e7c46a", hatKind: "beanie", scarf: "#d23a3a" },
  { coat: "#7a4f8f", pants: "#2b2f45", hat: "#ffffff", hatKind: "earmuff", scarf: "#7fe0a8" },
  { coat: "#2e7d57", pants: "#3b2f2a", hat: "#d23a3a", hatKind: "beanie", scarf: "#ffffff", skin: "#c99a76" },
  { coat: "#b5892b", pants: "#2f3b66", hat: "#6b2f2f", hatKind: "bonnet", scarf: "#3f6fb5", scale: 0.8 },
  { coat: "#e0577a", pants: "#2b2f45", hat: "#ffffff", hatKind: "beanie", scarf: "#ffffff", skin: "#8d5e43", scale: 0.85 },
];
export const SHOPKEEPER_LOOKS: PersonLook[] = [
  { coat: "#6b4a2f", pants: "#2b2f45", hat: "#ffffff", hatKind: "none", apron: true },
  { coat: "#4058b8", pants: "#2b2f45", hat: "#2b2f45", hatKind: "top", apron: true, skin: "#e0b08c" },
  { coat: "#2e7d57", pants: "#3b2a22", hat: "#d23a3a", hatKind: "beanie", apron: true, skin: "#a87553" },
];
export const CAROLER_LOOKS: PersonLook[] = [
  { coat: "#7a2f2f", pants: "#2b2f45", hat: "#2b2f45", hatKind: "top", scarf: "#ffffff", book: true },
  { coat: "#2f5a7a", pants: "#2b2f45", hat: "#e7e1f5", hatKind: "bonnet", scarf: "#d23a3a", book: true, skin: "#c99a76" },
  { coat: "#4a6b2f", pants: "#2b2f45", hat: "#d23a3a", hatKind: "beanie", scarf: "#ffd27a", book: true, scale: 0.85 },
];
