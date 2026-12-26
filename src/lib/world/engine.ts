import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { Lang } from "@/i18n/config";
import { dict } from "@/i18n/dict";
import type { OrnamentType } from "@/lib/tree";
import { brandBaseline, clamp, easeInOutCubic, FrameGovernor, STORY } from "@/lib/village3d/policy";
import { CAPTION_FONT, labelTexture, radialTexture } from "@/lib/village3d/textures";
import { buildBuilding, type BuildCtx } from "./buildings";
import {
  animateRig, CAROLER_LOOKS, makePerson, makeReindeer, PLAYER_LOOK, SANTA_LOOK, SHOPKEEPER_LOOKS, VILLAGER_LOOKS, type Rig,
} from "./characters";
import { insideBox, resolve, type BoxCollider, type Collider, type Vec2 } from "./collision";
import { Batch, G } from "./geo";
import { buildBakeryInterior, buildPostInterior, clampInRoom, type Room } from "./interiors";
import {
  BOUNDARY, BUILDINGS, buildColliders, collectiblePositions, doorPoint, INTERACTABLES, rand, SANTA_SPOT, SLEIGH, SPAWN, STAMPS,
  TRAIN_R, WALK_LOOPS, type Interactable,
  TREE,
} from "./layout";
import { Particles } from "./particles";
import { isNewYearWindow } from "@/lib/seoul/newYear";
import { ZONES } from "@/lib/seoul/zones";
import {
  buildBackdrop, buildCarousel, buildGround, buildLamps, buildSmallProps, buildStalls, buildTrack, buildTree, buildWater, type PropsOut,
} from "./props";
import { bloomOn, SNOW_MAX, WORLD_MAX_LEVEL, WORLD_QUALITY } from "./quality";
import { bubbleTexture } from "./textures";
import { createRemotes, type Remotes } from "./remote";

export type Pose = "none" | "wave" | "cheer" | "peace" | "sit";
export type Area = "out" | "post" | "bakery";
export type DoorTransitionPhase = "idle" | "entering" | "closing" | "closed" | "opening";

export type WorldOptions = {
  lang: Lang;
  reducedMotion: boolean;
  initialLevel: number;
  /** 품질을 고정(테스트·스크린샷용). 자동 조절을 끔 */
  fixedLevel?: number;
  desktop: boolean;
  /** 간판 글자(가게 id → 이름) */
  label: (id: string) => string;
  ornaments: OrnamentType[];
  stampsDone: string[];
  collected: number[];
  /** 지난번에 빈 소원 수(광장에서 등불로 띄움) */
  wishes: number;
  /** 지금 시각(ms). ?date= 미리보기를 쓰면 그 시각. 없으면 실제 시각 */
  now?: number;
  fadeEl?: HTMLElement | null;
  onProgress?: (pct: number) => void;
  onIntroDone?: () => void;
  onDoorTransition?: (phase: DoorTransitionPhase, target: Area) => void;
  onReady: () => void;
  onNear: (it: Interactable | null) => void;
  onInteract: (it: Interactable) => void;
  onStamp: (id: string, got: number, total: number) => void;
  onCollect: (index: number, got: number, total: number) => void;
  onCelebrate: () => void;
  onArea: (a: Area) => void;
  onFps?: (fps: number, level: number) => void;
  onSlow: () => void;
};

export type WorldState = {
  x: number;
  z: number;
  yaw: number;
  area: Area;
  near: string | null;
  level: number;
  fps: number;
  stamps: string[];
  collected: number;
  speed: number;
  ready: boolean;
  /** 처음 카메라가 마을로 내려오는 연출이 끝났는지 */
  introDone: boolean;
  /** 한 프레임의 장면 갱신(렌더 제외)에 든 평균 시간(ms) */
  updateMs: number;
  /** 그리기 호출 수·삼각형 수(마지막 프레임) */
  calls: number;
  triangles: number;
};

export type WorldController = {
  setMove: (x: number, y: number) => void;
  /** 패널이 열려 있을 때 키 입력을 막음 */
  setInputEnabled: (on: boolean) => void;
  setRun: (on: boolean) => void;
  interact: () => void;
  setPhotoMode: (on: boolean) => void;
  setPose: (p: Pose) => void;
  /** plain: 서비스 이름·캡션과 소원등 글자 팻말 없이(연말 포스터 바탕용) */
  capture: (plain?: boolean) => Promise<Blob>;
  launchLantern: () => void;
  /** 소원등(연말 모드): 글자 팻말이 달린 등불을 띄움. hover 높이에 머묾 */
  launchWish: (w: { label: string; color: string; ahead?: number }) => void;
  /** 이 기기에서 띄운 소원등을 하늘에 남겨 둠(색만) */
  setSavedWishes: (colors: string[]) => void;
  /** 트리 옆 작은 팻말(카운트다운 등). null이면 숨김 */
  setSign: (text: string | null) => void;
  /** 잠시 하늘 쪽으로 카메라를 올림 */
  lookUp: (seconds: number) => void;
  setOrnaments: (ids: OrnamentType[]) => void;
  fireworks: () => void;
  teleport: (x: number, z: number, yaw?: number) => void;
  /** 같은 마을에 들어온 다른 사람들(채팅 서버가 있을 때만 채워짐) */
  remote: Pick<Remotes, "setAll" | "add" | "remove" | "moves" | "say" | "clear" | "stats" | "size" | "drawn">;
  /** 카메라 각도(사진·테스트용) */
  setView: (yaw: number, pitch: number, dist: number) => void;
  state: () => WorldState;
  dispose: () => void;
};

const WALK = 4.2;
const RUN = 7.6;
const PLAYER_R = 0.42;
const FOG = "#1d2650";

const ORN_LOOK: Record<OrnamentType, { geo: keyof typeof G; color: string; s: number }> = {
  star: { geo: "sphereLo", color: "#ffd572", s: 0.6 },
  red: { geo: "sphere", color: "#e0433c", s: 0.5 },
  gold: { geo: "sphere", color: "#f2c34f", s: 0.5 },
  blue: { geo: "sphere", color: "#5b8cff", s: 0.5 },
  cane: { geo: "torus", color: "#ff7a7a", s: 0.5 },
  bell: { geo: "cone8", color: "#f2c34f", s: 0.55 },
  gift: { geo: "box", color: "#d23a3a", s: 0.42 },
  snowman: { geo: "sphere", color: "#ffffff", s: 0.48 },
  cookie: { geo: "cyl8", color: "#b8743a", s: 0.5 },
  sock: { geo: "box", color: "#e0433c", s: 0.4 },
  flake: { geo: "sphereLo", color: "#dff0ff", s: 0.55 },
  heart: { geo: "sphere", color: "#ff7fb0", s: 0.48 },
  flag: { geo: "sphere", color: "#8fb6ff", s: 0.5 },
};

function angleLerp(a: number, b: number, k: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
}

export function createWorld(canvas: HTMLCanvasElement, opts: WorldOptions): WorldController {
  const disposables: Array<{ dispose(): void }> = [];
  const track = <T extends { dispose(): void }>(x: T) => {
    disposables.push(x);
    return x;
  };

  const governor = new FrameGovernor(opts.fixedLevel ?? opts.initialLevel, { windowSec: 2, lowFps: 38, highFps: 56, fallbackFps: 18, fallbackWindows: 3 }, WORLD_MAX_LEVEL);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: opts.desktop, powerPreference: "high-performance", preserveDrawingBuffer: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(FOG, 0.0125);
  scene.background = new THREE.Color("#0c1330");
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 600);

  const outdoor = new THREE.Group();
  scene.add(outdoor);
  const remotes = createRemotes(outdoor);

  // ---------- 하늘·달·별 ----------
  {
    const skyGeo = track(new THREE.SphereGeometry(420, 24, 16));
    const skyMat = track(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color("#060a1f") }, mid: { value: new THREE.Color("#18225a") }, low: { value: new THREE.Color("#3d4a8a") } },
        vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
        fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP;
          void main(){ float h = vP.y; vec3 c = h>0.18 ? mix(mid, top, smoothstep(0.18,0.75,h)) : mix(low, mid, smoothstep(-0.05,0.18,h)); gl_FragColor = vec4(c,1.0);} `,
      }),
    );
    const sky = new THREE.Mesh(skyGeo, skyMat);
    sky.renderOrder = -10;
    outdoor.add(sky);
    const n = 1100;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = rand(i * 3) * Math.PI * 2;
      const y = 0.12 + Math.pow(rand(i * 3 + 1), 0.7) * 0.88;
      const r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(a) * r * 400, y * 400, Math.sin(a) * r * 400], i * 3);
    }
    const sg = track(new THREE.BufferGeometry());
    sg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(sg, track(new THREE.PointsMaterial({ color: "#fff6d8", size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 })));
    outdoor.add(stars);
    const moon = new THREE.Mesh(track(new THREE.CircleGeometry(1, 40)), track(new THREE.MeshBasicMaterial({ color: "#fff3c8", fog: false, toneMapped: false })));
    moon.position.set(-120, 150, -260);
    moon.scale.setScalar(16);
    moon.lookAt(0, 0, 0);
    outdoor.add(moon);
    const halo = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: track(radialTexture("rgba(255,240,200,0.5)")), fog: false, depthWrite: false, transparent: true })));
    halo.position.copy(moon.position);
    halo.scale.setScalar(110);
    outdoor.add(halo);
  }

  // ---------- 빛 ----------
  const hemi = new THREE.HemisphereLight("#a8b8ff", "#3b2f52", 1.25);
  scene.add(hemi);
  const moonLight = new THREE.DirectionalLight("#d2dcff", 1.25);
  moonLight.shadow.camera.left = -22;
  moonLight.shadow.camera.right = 22;
  moonLight.shadow.camera.top = 22;
  moonLight.shadow.camera.bottom = -22;
  moonLight.shadow.camera.near = 1;
  moonLight.shadow.camera.far = 120;
  moonLight.shadow.bias = -0.0015;
  moonLight.shadow.normalBias = 0.04;
  scene.add(moonLight, moonLight.target);
  const warm = [0, 1, 2].map(() => {
    const l = new THREE.PointLight("#ffb866", 0, 26, 1.5);
    scene.add(l);
    return l;
  });

  // ---------- 정적 지오메트리 ----------
  const solidMat = track(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  const glowMat = track(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  const S = new Batch();
  const L = new Batch();
  const signs = new THREE.Group();
  outdoor.add(signs);
  const glowPoints: THREE.Vector3[] = [];
  const chimneys: THREE.Vector3[] = [];
  const ctx: BuildCtx = { solid: S, glow: L, signs, glowPoints, chimneys, eaves: [], disposables, label: opts.label };
  const roofTops = BUILDINGS.map((b) => buildBuilding(b, ctx).ridgeTop);
  const props: PropsOut = { bulbs: [], glowPoints, treeSlots: [], treeStar: new THREE.Vector3() };
  buildTree(S, L, props);
  buildLamps(S, L, props);
  buildSmallProps(S, L);
  buildStalls(S, L, props);
  buildTrack(S);
  const water = buildWater(S, disposables);
  outdoor.add(water);
  const carousel = buildCarousel(S, L, disposables);
  outdoor.add(carousel.rotor);
  carousel.rotor.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  // 스탬프 받침
  for (const s of STAMPS) {
    S.put(G.cyl8, "#efd9b8", [s.x, 0.45, s.z], [0, 0, 0], [0.7, 0.9, 0.7]);
    S.put(G.cyl8, "#a33a34", [s.x, 0.94, s.z], [0, 0, 0], [0.9, 0.12, 0.9]);
  }
  const solid = S.build(solidMat)!;
  solid.castShadow = true;
  solid.receiveShadow = true;
  const glow = L.build(glowMat)!;
  outdoor.add(solid, glow);
  const ground = buildGround(disposables);
  outdoor.add(ground);
  outdoor.add(buildBackdrop(disposables));
  opts.onProgress?.(65);

  // ---------- 실내 ----------
  const roomS = new Batch();
  const roomL = new Batch();
  const rooms: Record<"post" | "bakery", Room> = { post: buildPostInterior(roomS, roomL), bakery: buildBakeryInterior(roomS, roomL) };
  const indoor = new THREE.Group();
  const roomSolid = roomS.build(solidMat)!;
  roomSolid.receiveShadow = true;
  indoor.add(roomSolid, roomL.build(glowMat)!);
  indoor.visible = false;
  scene.add(indoor);

  // ---------- 빛 번짐(창문·가로등) ----------
  const glowTex = track(radialTexture("rgba(255,214,140,0.9)"));
  const makeHalo = (pts: THREE.Vector3[], size: number, color = "#ffcf85") => {
    const g = track(new THREE.BufferGeometry().setFromPoints(pts));
    const m = track(new THREE.PointsMaterial({ color, size, map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7, toneMapped: false }));
    return new THREE.Points(g, m);
  };
  const halos = makeHalo(glowPoints, 2.2);
  outdoor.add(halos);
  const roomHalos = makeHalo([...rooms.post.glowPoints, ...rooms.bakery.glowPoints], 1.6);
  indoor.add(roomHalos);

  // ---------- 전구(트리·노점) ----------
  const bulbGeo = track(new THREE.IcosahedronGeometry(0.11, 0));
  const bulbMat = track(new THREE.MeshBasicMaterial({ toneMapped: false }));
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, props.bulbs.length);
  {
    const m = new THREE.Matrix4();
    props.bulbs.forEach((b, i) => {
      m.makeTranslation(b.p.x, b.p.y, b.p.z);
      bulbs.setMatrixAt(i, m);
      bulbs.setColorAt(i, b.color);
    });
  }
  outdoor.add(bulbs);
  const treeBulbIdx = props.bulbs.map((b, i) => (b.tree ? i : -1)).filter((i) => i >= 0);
  const bulbHaloGeo = track(new THREE.BufferGeometry().setFromPoints(treeBulbIdx.map((i) => props.bulbs[i].p)));
  const bulbHaloCol = new Float32Array(treeBulbIdx.length * 3);
  bulbHaloGeo.setAttribute("color", new THREE.BufferAttribute(bulbHaloCol, 3));
  const bulbHalos = new THREE.Points(
    bulbHaloGeo,
    track(new THREE.PointsMaterial({ size: 0.9, map: track(radialTexture()), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8, toneMapped: false })),
  );
  outdoor.add(bulbHalos);
  const starHalo = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: glowTex, color: "#ffe39a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
  starHalo.position.copy(props.treeStar);
  starHalo.scale.setScalar(5);
  outdoor.add(starHalo);

  // ---------- 트리 오너먼트(내 트리) ----------
  const ornGroup = new THREE.Group();
  outdoor.add(ornGroup);
  const ornMats = new Map<string, THREE.Material>();
  function setOrnaments(ids: OrnamentType[]) {
    ornGroup.clear();
    ids.slice(0, props.treeSlots.length).forEach((id, i) => {
      const look = ORN_LOOK[id] ?? ORN_LOOK.red;
      let mat = ornMats.get(look.color);
      if (!mat) {
        mat = track(new THREE.MeshLambertMaterial({ color: look.color, emissive: look.color, emissiveIntensity: 0.45, flatShading: true }));
        ornMats.set(look.color, mat);
      }
      const m = new THREE.Mesh(G[look.geo], mat);
      const p = props.treeSlots[i];
      m.position.set(p.x * 1.05, p.y - 0.1, p.z * 1.05);
      m.scale.setScalar(look.s);
      if (look.geo === "cone8") m.rotation.x = Math.PI;
      if (look.geo === "cyl8") {
        m.scale.set(look.s, 0.12, look.s);
        m.rotation.x = Math.PI / 2;
      }
      m.userData.base = m.position.y;
      ornGroup.add(m);
    });
  }
  setOrnaments(opts.ornaments);

  // ---------- 충돌 ----------
  const outColliders: Collider[] = buildColliders();
  const buildingBoxes = outColliders.slice(0, BUILDINGS.length) as BoxCollider[];
  const thinPosts = outColliders.filter((c): c is Extract<Collider, { kind: "circle" }> => c.kind === "circle" && c.r < 1.2);

  // ---------- 캐릭터 ----------
  const player = makePerson(PLAYER_LOOK);
  scene.add(player.root);
  player.root.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  const pos = new THREE.Vector3(SPAWN.x, 0, SPAWN.z);
  let facing = SPAWN.yaw;
  const vel = new THREE.Vector2();

  type Npc = {
    rig: Rig;
    line: string;
    loop?: Vec2[];
    seg: number;
    t: number;
    home: Vec2 & { yaw: number };
    speed: number;
    bubble?: THREE.Sprite;
    sway?: number;
  };
  const speech = dict[opts.lang].world.npc;
  const npcs: Npc[] = [];
  const addNpc = (rig: Rig, home: Vec2 & { yaw: number }, line: string, loop?: Vec2[], speed = 1.3) => {
    rig.root.position.set(home.x, 0, home.z);
    rig.root.rotation.y = home.yaw;
    rig.root.traverse((o) => ((o as THREE.Mesh).castShadow = true));
    outdoor.add(rig.root);
    const n: Npc = { rig, line, loop, seg: 0, t: 0, home, speed };
    npcs.push(n);
    return n;
  };
  // 산타(썰매 옆)
  addNpc(makePerson(SANTA_LOOK), { x: SANTA_SPOT.x, z: SANTA_SPOT.z, yaw: 2.6 }, speech.santa);
  // 순록 둘(썰매 앞)
  {
    const fx = Math.sin(SLEIGH.rot);
    const fz = Math.cos(SLEIGH.rot);
    for (const side of [-1, 1]) {
      const r = makeReindeer();
      const px = SLEIGH.x + fx * 3.4 + Math.cos(SLEIGH.rot) * side * 0.8;
      const pz = SLEIGH.z + fz * 3.4 - Math.sin(SLEIGH.rot) * side * 0.8;
      addNpc(r, { x: px, z: pz, yaw: SLEIGH.rot }, speech.reindeer);
      outColliders.push({ kind: "circle", x: px, z: pz, r: 0.7 });
    }
  }
  // 가게 주인 셋(가게 문 옆)
  (["toys", "bakery", "candy"] as const).forEach((id, i) => {
    const b = BUILDINGS.find((x) => x.id === id)!;
    const dp = doorPoint(b, 0.9);
    const side = { x: Math.cos(b.rot) * 2.2, z: -Math.sin(b.rot) * 2.2 };
    const home = { x: dp.x + side.x, z: dp.z + side.z, yaw: b.rot };
    addNpc(makePerson(SHOPKEEPER_LOOKS[i]), home, speech.shopkeeper);
    outColliders.push({ kind: "circle", x: home.x, z: home.z, r: 0.45 });
  });
  // 캐럴 가수 셋(광장 남쪽)
  CAROLER_LOOKS.forEach((look, i) => {
    const home = { x: -4.2 + i * 1.1, z: 13.4 - Math.abs(i - 1) * 0.35, yaw: 0.1 };
    const n = addNpc(makePerson(look), home, speech.caroler);
    n.sway = i * 1.3;
    outColliders.push({ kind: "circle", x: home.x, z: home.z, r: 0.45 });
  });
  // 산책하는 마을 사람
  VILLAGER_LOOKS.forEach((look, i) => {
    const loop = WALK_LOOPS[i % WALK_LOOPS.length];
    const n = addNpc(makePerson(look), { ...loop[0], yaw: 0 }, speech.villager[i % speech.villager.length], loop, 1.1 + (i % 3) * 0.2);
    n.seg = i % loop.length;
    n.t = rand(i) * 0.8;
  });
  // 걷는 순록 하나(동쪽 길)
  addNpc(makeReindeer(), { x: 20, z: 1.5, yaw: 0 }, speech.reindeer, [{ x: 16, z: 2 }, { x: 40, z: 2 }], 0.9);

  // ---------- 말풍선 ----------
  const bubbleTex = new Map<string, { texture: THREE.Texture; aspect: number }>();
  function bubbleFor(n: Npc) {
    if (n.bubble) return n.bubble;
    let lt = bubbleTex.get(n.line);
    if (!lt) {
      lt = bubbleTexture(n.line);
      track(lt.texture);
      bubbleTex.set(n.line, lt);
    }
    const sp = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: lt.texture, transparent: true, depthTest: false, fog: false })));
    sp.scale.set(0.58 * lt.aspect, 0.58, 1);
    sp.renderOrder = 20;
    outdoor.add(sp);
    n.bubble = sp;
    return sp;
  }

  // ---------- 발자국 ----------
  const FOOT = 180;
  const footGeo = track(new THREE.CircleGeometry(0.13, 8));
  footGeo.rotateX(-Math.PI / 2);
  footGeo.scale(1, 1, 1.7);
  const foot = new THREE.InstancedMesh(footGeo, track(new THREE.MeshLambertMaterial({ color: "#aab6d8", transparent: true, opacity: 0.75, depthWrite: false })), FOOT);
  foot.count = 0;
  scene.add(foot);
  let footNext = 0;
  let footDist = 0;
  let footSide = 1;
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const UP = new THREE.Vector3(0, 1, 0);
  function stepPrint() {
    const side = (footSide = -footSide);
    const ox = Math.cos(facing) * 0.14 * side;
    const oz = -Math.sin(facing) * 0.14 * side;
    tmpQ.setFromAxisAngle(UP, facing);
    tmpM.compose(new THREE.Vector3(pos.x + ox, 0.03, pos.z + oz), tmpQ, new THREE.Vector3(1, 1, 1));
    foot.setMatrixAt(footNext, tmpM);
    footNext = (footNext + 1) % FOOT;
    foot.count = Math.min(FOOT, foot.count + 1);
    foot.instanceMatrix.needsUpdate = true;
  }

  // ---------- 눈 ----------
  const snowPos = new Float32Array(SNOW_MAX * 3);
  const SNOW_BOX = { w: 70, h: 26 };
  for (let i = 0; i < SNOW_MAX; i++) snowPos.set([(rand(i) - 0.5) * SNOW_BOX.w, rand(i + 0.5) * SNOW_BOX.h, (rand(i + 0.25) - 0.5) * SNOW_BOX.w], i * 3);
  const snowGeo = track(new THREE.BufferGeometry());
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3).setUsage(THREE.DynamicDrawUsage));
  const snow = new THREE.Points(snowGeo, track(new THREE.PointsMaterial({ color: "#ffffff", size: 0.2, map: track(radialTexture()), transparent: true, depthWrite: false, opacity: 0.9 })));
  snow.frustumCulled = false;
  scene.add(snow);

  // ---------- 연기·불꽃·반짝임 ----------
  const smokeTex = track(radialTexture("rgba(225,230,250,0.6)"));
  const smoke = new Particles(220, smokeTex);
  outdoor.add(smoke.points);
  disposables.push(smoke);
  smoke.drag = 0.4;
  const sparkTex = track(radialTexture("rgba(255,255,255,1)"));
  const sparks = new Particles(1800, sparkTex, { additive: true, fog: false });
  sparks.gravity = 3.2;
  sparks.drag = 1.1;
  scene.add(sparks.points);
  disposables.push(sparks);
  const smokeTimers = chimneys.map((_, i) => rand(i) * 2);

  // ---------- 기차 ----------
  const train = new THREE.Group();
  {
    const cars = [
      { c: "#c33f3f", engine: true },
      { c: "#2e7d57" },
      { c: "#4058b8" },
      { c: "#b5892b" },
    ];
    cars.forEach((car, i) => {
      const B = new Batch();
      const z = 0;
      B.put(G.box, car.c, [0, 0.9, z], [0, 0, 0], [1.3, 1.0, 2.2]);
      B.put(G.box, "#2b2f45", [0, 0.35, z], [0, 0, 0], [1.2, 0.3, 2.0]);
      for (const sx of [-0.62, 0.62]) for (const sz of [-0.65, 0.65]) B.put(G.cyl8, "#2b2f45", [sx, 0.35, z + sz], [0, 0, Math.PI / 2], [0.5, 0.12, 0.5]);
      if (car.engine) {
        B.put(G.cyl12, "#2b2f45", [0, 1.3, z + 0.5], [Math.PI / 2, 0, 0], [1.0, 1.4, 1.0]);
        B.put(G.cyl8, "#2b2f45", [0, 2.0, z + 0.9], [0, 0, 0], [0.35, 0.7, 0.35]);
        B.put(G.box, "#c33f3f", [0, 1.75, z - 0.6], [0, 0, 0], [1.3, 1.1, 1.0]);
        B.put(G.box, "#ffd27a", [0, 1.4, z + 1.15], [0, 0, 0], [0.9, 0.12, 0.1]);
      } else {
        for (let k = 0; k < 3; k++) B.put(G.box, ["#d23a3a", "#ffd27a", "#fff6e5", "#7fe0a8"][(i + k) % 4], [0, 1.6, z - 0.6 + k * 0.6], [0, k, 0], [0.5, 0.5, 0.5]);
      }
      train.add(B.build(solidMat)!);
    });
    const lamp = new THREE.Mesh(G.sphereLo, track(new THREE.MeshBasicMaterial({ color: "#ffe39a", toneMapped: false })));
    lamp.position.set(0, 1.35, 1.25);
    lamp.scale.setScalar(0.35);
    train.add(lamp);
    train.traverse((o) => {
      (o as THREE.Mesh).castShadow = true;
      o.matrixAutoUpdate = true;
    });
  }
  outdoor.add(train);
  let trainA = 0.4;

  // ---------- 스탬프·수집품 ----------
  const stampDone = new Set(opts.stampsDone);
  const stampMeshes = STAMPS.map((s) => {
    const m = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 16)), track(new THREE.MeshBasicMaterial({ color: stampDone.has(s.id) ? "#ffd572" : "#8a93b8", toneMapped: false })));
    m.rotation.x = Math.PI / 2;
    m.position.set(s.x, 1.7, s.z);
    outdoor.add(m);
    return m;
  });
  // 스탬프 자리마다 서울 스팟 이름 팻말(M4)
  STAMPS.forEach((s) => {
    const z = ZONES.find((x) => x.id === s.id);
    if (!z) return;
    const lt = labelTexture(z[opts.lang], z.color, "#fff6e5");
    track(lt.texture);
    const sp = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: lt.texture, transparent: true })));
    sp.scale.set(0.55 * lt.aspect, 0.55, 1);
    sp.position.set(s.x, 2.45, s.z);
    outdoor.add(sp);
  });
  const flakePos = collectiblePositions(outColliders, 24);
  const got = new Set(opts.collected.filter((i) => i < flakePos.length));
  const flakeGeo = track(new THREE.OctahedronGeometry(0.22, 0));
  const flakes = new THREE.InstancedMesh(flakeGeo, track(new THREE.MeshBasicMaterial({ color: "#9fcbff" })), flakePos.length);
  outdoor.add(flakes);
  const flakeHalo = makeHalo(flakePos.map((p) => new THREE.Vector3(p.x, 1.2, p.z)), 1.4, "#9fd0ff");
  outdoor.add(flakeHalo);
  function refreshFlakeHalo() {
    const a = flakeHalo.geometry.getAttribute("position") as THREE.BufferAttribute;
    flakePos.forEach((p, i) => a.setXYZ(i, p.x, got.has(i) ? -50 : 1.2, p.z));
    a.needsUpdate = true;
  }
  refreshFlakeHalo();

  // ---------- 상호작용 표시 ----------
  const marker = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.28, 0)), track(new THREE.MeshBasicMaterial({ color: "#ffd572", toneMapped: false })));
  marker.scale.set(1, 1.5, 1);
  marker.visible = false;
  scene.add(marker);
  const ring = new THREE.Mesh(track(new THREE.RingGeometry(0.9, 1.1, 32)), track(new THREE.MeshBasicMaterial({ color: "#ffd572", transparent: true, opacity: 0.55, toneMapped: false, depthWrite: false })));
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  scene.add(ring);

  // ---------- 등불 ----------
  const LANTERN_MAX = 60;
  const lanternGeo = track(new THREE.CylinderGeometry(0.28, 0.2, 0.55, 8));
  const lanterns = new THREE.InstancedMesh(lanternGeo, track(new THREE.MeshBasicMaterial({ color: "#ffb45c", toneMapped: false })), LANTERN_MAX);
  lanterns.count = 0;
  lanterns.frustumCulled = false;
  scene.add(lanterns);
  type Lantern = { p: THREE.Vector3; t: number; seed: number };
  const lanternList: Lantern[] = [];
  const lanternHaloGeo = track(new THREE.BufferGeometry());
  const lanternHaloPos = new Float32Array(LANTERN_MAX * 3).fill(-999);
  lanternHaloGeo.setAttribute("position", new THREE.BufferAttribute(lanternHaloPos, 3));
  const lanternHalo = new THREE.Points(lanternHaloGeo, track(new THREE.PointsMaterial({ color: "#ffb45c", size: 2.4, map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
  lanternHalo.frustumCulled = false;
  scene.add(lanternHalo);
  function launchLanternAt(p: THREE.Vector3) {
    if (lanternList.length >= LANTERN_MAX) lanternList.shift();
    lanternList.push({ p: p.clone(), t: 0, seed: Math.random() * 10 });
  }
  // 새해 등불 축제(M4): 한국 시간 12/31 18시~1/1, 또는 ?newyear=1
  const newYear = isNewYearWindow(new Date(opts.now ?? Date.now())) || /[?&]newyear=1(&|$)/.test(window.location.search);
  let festivalT = 0;
  if (newYear) {
    for (let i = 0; i < 24; i++) {
      const a = rand(i * 5 + 3) * Math.PI * 2;
      const d = 4 + rand(i * 5 + 4) * 16;
      launchLanternAt(new THREE.Vector3(Math.sin(a) * d, 2 + rand(i) * 40, Math.cos(a) * d));
    }
  }
  for (let i = 0; i < Math.min(6, opts.wishes); i++) {
    const a = (i / 6) * Math.PI * 2;
    launchLanternAt(new THREE.Vector3(Math.sin(a) * 7, 3 + i * 3.5, Math.cos(a) * 7));
  }

  // ---------- 소원등(연말 모드) ----------
  // 글자 팻말이 달린 큰 등불. 띄운 것은 hover 높이에서 천천히 흔들리며 머묾.
  type WishLamp = { g: THREE.Group; label: THREE.Sprite | null; t: number; seed: number; hover: number; rise: boolean };
  const wishLamps: WishLamp[] = [];
  const savedLamps: WishLamp[] = [];
  const wishBodyGeo = track(new THREE.CylinderGeometry(0.42, 0.3, 0.8, 10));
  const wishTopGeo = track(new THREE.CylinderGeometry(0.3, 0.42, 0.08, 10));
  function makeLamp(color: string, label: string | null): WishLamp {
    const g = new THREE.Group();
    const body = new THREE.Mesh(wishBodyGeo, track(new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color("#ffb45c"), 0.45), toneMapped: false })));
    g.add(body);
    const top = new THREE.Mesh(wishTopGeo, track(new THREE.MeshBasicMaterial({ color: "#7a4a1c" })));
    top.position.y = 0.42;
    g.add(top);
    const halo = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: glowTex, color: "#ffc27a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
    halo.scale.setScalar(3.2);
    g.add(halo);
    let sp: THREE.Sprite | null = null;
    if (label) {
      const lt = labelTexture(label, "rgba(11,18,41,0.82)", "#fff6e5");
      track(lt.texture);
      sp = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: lt.texture, transparent: true, depthWrite: false })));
      const h = 0.5;
      sp.scale.set(Math.min(7, h * lt.aspect), Math.min(7, h * lt.aspect) / lt.aspect, 1);
      sp.position.y = 1.05;
      g.add(sp);
    }
    outdoor.add(g);
    return { g, label: sp, t: 0, seed: Math.random() * 10, hover: 0, rise: true };
  }
  function launchWish(w: { label: string; color: string; ahead?: number }) {
    if (wishLamps.length >= 6) {
      const old = wishLamps.shift()!;
      outdoor.remove(old.g);
    }
    const lamp = makeLamp(w.color, w.label.slice(0, 40));
    const ahead = w.ahead ?? 4;
    lamp.g.position.set(pos.x + Math.sin(facing) * ahead, 1.4, pos.z + Math.cos(facing) * ahead);
    lamp.hover = 7.5 + wishLamps.length * 1.6;
    wishLamps.push(lamp);
  }
  function setSavedWishes(colors: string[]) {
    for (const l of savedLamps) outdoor.remove(l.g);
    savedLamps.length = 0;
    colors.slice(0, 24).forEach((c, i) => {
      const lamp = makeLamp(c, null);
      const a = i * 2.39996; // 해바라기 배치
      const d = 6 + Math.sqrt(i) * 3.2;
      lamp.g.position.set(TREE.x + Math.sin(a) * d, 13 + (i % 5) * 2.4, TREE.z + Math.cos(a) * d);
      lamp.rise = false;
      lamp.hover = lamp.g.position.y;
      savedLamps.push(lamp);
    });
  }
  function updateWishLamps(dt: number) {
    for (const l of wishLamps) {
      l.t += dt;
      const y = l.g.position.y;
      if (l.rise) {
        // 처음엔 빠르게, hover 높이에 가까워지면 느리게
        l.g.position.y = y + Math.max(0.15, (l.hover - y) * 0.6) * dt;
        if (l.g.position.y >= l.hover - 0.05) l.rise = false;
      } else {
        l.g.position.y = l.hover + Math.sin(now * 0.8 + l.seed) * 0.25;
      }
      l.g.position.x += Math.sin(now * 0.4 + l.seed) * dt * 0.12;
      l.g.rotation.y += dt * 0.3;
    }
    for (const l of savedLamps) {
      l.g.position.y = l.hover + Math.sin(now * 0.6 + l.seed) * 0.35;
      l.g.rotation.y += dt * 0.2;
    }
  }
  let skyLook = 0;

  // ---------- 트리 옆 작은 팻말(카운트다운) ----------
  let sign: THREE.Sprite | null = null;
  let signText = "";
  function setSign(text: string | null) {
    if ((text ?? "") === signText) return;
    signText = text ?? "";
    if (sign) {
      outdoor.remove(sign);
      sign.material.map?.dispose();
      sign.material.dispose();
      sign = null;
    }
    if (!text) return;
    const lt = labelTexture(text, "#14304a", "#fff6e5");
    sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt.texture, transparent: true }));
    sign.scale.set(0.42 * lt.aspect, 0.42, 1);
    sign.position.set(TREE.x, 3.3, TREE.z + 4.2);
    outdoor.add(sign);
  }

  // ---------- 하늘 썰매(이벤트) ----------
  const skySleigh = new THREE.Group();
  {
    const B = new Batch();
    B.put(G.box, "#b52f2f", [0, 0.8, 0], [0, 0, 0], [1.6, 0.8, 2.6]);
    B.put(G.box, "#b52f2f", [0, 1.35, -1.0], [0, 0, 0], [1.6, 0.6, 0.5]);
    for (const sx of [-0.7, 0.7]) B.put(G.box, "#ffd27a", [sx, 0.15, 0.1], [0, 0, 0], [0.1, 0.1, 3.0]);
    B.put(G.sphere, "#6b4a2f", [0, 1.7, -0.3], [0, 0, 0], [1.1, 1.1, 1.0]);
    const m = B.build(solidMat)!;
    m.matrixAutoUpdate = true;
    skySleigh.add(m);
    const santa = makePerson(SANTA_LOOK);
    santa.root.position.set(0, 0.6, 0.4);
    santa.root.scale.setScalar(0.85);
    santa.pose = "wave";
    santa.wave = 1;
    skySleigh.add(santa.root);
    skySleigh.userData.santa = santa;
    const deer: Rig[] = [];
    for (let i = 0; i < 4; i++) {
      const r = makeReindeer();
      r.root.position.set(i % 2 ? 0.7 : -0.7, 0.4, 3.4 + Math.floor(i / 2) * 2.2);
      skySleigh.add(r.root);
      deer.push(r);
    }
    skySleigh.userData.deer = deer;
  }
  skySleigh.visible = false;
  outdoor.add(skySleigh);
  let paradeT = -1;

  // ---------- 불꽃놀이 ----------
  type Rocket = { p: THREE.Vector3; v: THREE.Vector3; fuse: number; color: THREE.Color };
  const rockets: Rocket[] = [];
  const FW_COLORS = ["#ffd572", "#ff6b5f", "#7fe0a8", "#8fb6ff", "#ff9fc4", "#ffffff"].map((c) => new THREE.Color(c));
  const fireworkQueue: number[] = [];
  function fireworks(waves = 1) {
    for (let w = 0; w < waves; w++) for (let i = 0; i < 6; i++) fireworkQueue.push(now + w * 2.4 + i * 0.35 + Math.random() * 0.2);
    fireworkQueue.sort((a, b) => a - b);
  }
  function launchRocket() {
    const a = Math.random() * Math.PI * 2;
    const base = new THREE.Vector3(Math.sin(a) * 18, 1, -38 + Math.cos(a) * 10);
    rockets.push({ p: base, v: new THREE.Vector3((Math.random() - 0.5) * 3, 26 + Math.random() * 6, (Math.random() - 0.5) * 3), fuse: 1.05 + Math.random() * 0.35, color: FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)] });
  }
  function burst(p: THREE.Vector3, color: THREE.Color, n = 110, speed = 10) {
    const c2 = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
    const v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      v.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize().multiplyScalar(speed * (0.75 + Math.random() * 0.3));
      sparks.emit(p, v, i % 3 === 0 ? c2 : color, 1.5, 1.6 + Math.random() * 0.6);
    }
  }
  function sparkle(p: THREE.Vector3, color = "#cfe6ff") {
    const c = new THREE.Color(color);
    const v = new THREE.Vector3();
    for (let i = 0; i < 26; i++) {
      v.set(Math.random() - 0.5, Math.random() * 0.8 + 0.4, Math.random() - 0.5).normalize().multiplyScalar(3 + Math.random() * 2);
      sparks.emit(p, v, c, 0.7, 0.9);
    }
  }

  // ---------- 컴포저(블룸) ----------
  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  function ensureComposer() {
    if (composer) return composer;
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.45, 0.8);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
    return composer;
  }

  // ---------- 품질 ----------
  let quality = WORLD_QUALITY[governor.level];
  let useBloom = false;
  function applyQuality(level: number) {
    quality = WORLD_QUALITY[level];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.pixelRatio));
    snowGeo.setDrawRange(0, Math.round(SNOW_MAX * quality.snow * (opts.reducedMotion ? 0.3 : 1)));
    moonLight.castShadow = quality.shadows;
    if (quality.shadows) {
      const size = opts.desktop ? quality.shadowMap : Math.min(1024, quality.shadowMap);
      if (moonLight.shadow.mapSize.x !== size) {
        moonLight.shadow.mapSize.set(size, size);
        moonLight.shadow.map?.dispose();
        moonLight.shadow.map = null;
      }
    }
    useBloom = bloomOn(quality, opts.desktop);
    if (useBloom) ensureComposer();
    resize();
  }

  // ---------- 크기 ----------
  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 62 : 52;
    camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio();
    smoke.setScale(h * pr * 0.5);
    sparks.setScale(h * pr * 0.5);
    if (composer) {
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
    }
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  // ---------- 입력 ----------
  const keys = new Set<string>();
  const joy = new THREE.Vector2();
  let runToggle = false;
  let cam = { yaw: SPAWN.yaw - Math.PI, pitch: 0.36, dist: 8.5 };
  let camTarget = { ...cam };
  const lookAt = new THREE.Vector3(pos.x, 1.6, pos.z);

  const isTyping = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null;
    return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
  };
  let inputOn = true;
  const onKeyDown = (e: KeyboardEvent) => {
    if (!inputOn || isTyping(e) || e.metaKey || e.ctrlKey) return;
    const k = e.key.toLowerCase();
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(k)) {
      keys.add(k);
      if (k.startsWith("arrow")) e.preventDefault();
    }
    if ((k === "e" || k === "enter") && !e.repeat) {
      if (k === "enter" && (e.target as HTMLElement)?.tagName === "BUTTON") return;
      interact();
    }
  };
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  const onBlur = () => keys.clear();
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  const pointers = new Map<number, { x: number; y: number }>();
  let pinchStart = 0;
  let pinchDist = 0;
  const onDown = (e: PointerEvent) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
      pinchDist = camTarget.dist;
    }
  };
  const onMove = (e: PointerEvent) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pointers.size === 1) {
      camTarget.yaw -= dx * 0.006;
      camTarget.pitch = clamp(camTarget.pitch + dy * 0.004, photo ? -0.05 : 0.08, 1.15);
    } else if (pointers.size === 2 && pinchStart > 0) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      camTarget.dist = clamp((pinchDist * pinchStart) / Math.max(30, d), 2.6, 18);
    }
  };
  const onUp = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pinchStart = 0;
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    camTarget.dist = clamp(camTarget.dist * Math.exp(e.deltaY * 0.0012), 2.6, 18);
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });

  // ---------- 영역(바깥/실내) ----------
  let area: Area = "out";
  let near: Interactable | null = null;
  let fading = false;
  let photo = false;
  let pose: Pose = "none";
  let moveSpeed = 0;

  function setArea(a: Area, at: Vec2 & { yaw: number }) {
    area = a;
    outdoor.visible = a === "out";
    indoor.visible = a !== "out";
    snow.visible = a === "out";
    pos.set(at.x, 0, at.z);
    facing = at.yaw;
    vel.set(0, 0);
    cam.yaw = camTarget.yaw = at.yaw - Math.PI;
    if (a === "out") {
      cam.dist = camTarget.dist = 8.5;
      cam.pitch = camTarget.pitch = 0.36;
    } else {
      cam.dist = camTarget.dist = 5.2;
      cam.pitch = camTarget.pitch = 0.42;
    }
    lookAt.set(pos.x, 1.6, pos.z);
    foot.count = 0;
    footNext = 0;
    near = null;
    opts.onNear(null);
    opts.onArea(a);
    placeWarmLights();
  }

  async function fadeTo(fn: () => void, target: Area) {
    if (fading) return;
    fading = true;
    const onDoor = opts.onDoorTransition;
    const el = opts.fadeEl;
    if (onDoor && !opts.reducedMotion) {
      onDoor("entering", target);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      onDoor("closing", target);
      await new Promise((r) => setTimeout(r, 300));
      onDoor("closed", target);
      fn();
      await new Promise((r) => setTimeout(r, 240));
      onDoor("opening", target);
      await new Promise((r) => setTimeout(r, 420));
      onDoor("idle", target);
    } else if (el && !opts.reducedMotion) {
      el.style.transition = "opacity 220ms ease";
      el.style.opacity = "1";
      await new Promise((r) => setTimeout(r, 240));
      fn();
      await new Promise((r) => setTimeout(r, 60));
      el.style.opacity = "0";
    } else fn();
    fading = false;
  }

  function interactables(): Interactable[] {
    if (area === "out") return INTERACTABLES;
    return rooms[area].interactables;
  }

  function interact() {
    if (!near || fading || photo) return;
    const it = near;
    if (area === "out" && (it.id === "post" || it.id === "bakery")) {
      const room = rooms[it.id as "post" | "bakery"];
      void fadeTo(() => setArea(it.id as Area, room.spawn), it.id as Area);
      return;
    }
    if (it.kind === "exit" && area !== "out") {
      const b = BUILDINGS.find((x) => x.id === area)!;
      const dp = doorPoint(b, 2.4);
      void fadeTo(() => setArea("out", { ...dp, yaw: b.rot }), "out");
      return;
    }
    opts.onInteract(it);
  }

  function placeWarmLights() {
    if (area === "out") {
      warm[0].position.set(0, 6, 4);
      warm[0].intensity = 60;
      warm[0].distance = 30;
      const post = BUILDINGS[0];
      const dp = doorPoint(post, 2);
      warm[1].position.set(dp.x, 3.4, dp.z);
      warm[1].intensity = 24;
      warm[2].intensity = 18;
    } else {
      const r = rooms[area];
      r.lights.forEach((p, i) => {
        if (!warm[i]) return;
        warm[i].position.copy(p);
        warm[i].intensity = 14;
        warm[i].distance = 14;
      });
      for (let i = r.lights.length; i < warm.length; i++) warm[i].intensity = 0;
    }
  }
  placeWarmLights();

  // ---------- 카메라 ----------
  const camPos = new THREE.Vector3();
  const tmpV = new THREE.Vector3();
  const sampleV = new THREE.Vector3();
  function desiredCamera(out: THREE.Vector3) {
    const cp = Math.cos(cam.pitch);
    out.set(lookAt.x + Math.sin(cam.yaw) * cp * cam.dist, lookAt.y + Math.sin(cam.pitch) * cam.dist, lookAt.z + Math.cos(cam.yaw) * cp * cam.dist);
    if (area === "out") {
      // 건물에 가리면 카메라를 당겨 옴
      let best = 1;
      for (let s = 1; s <= 14; s++) {
        const k = s / 14;
        sampleV.lerpVectors(lookAt, out, k);
        for (let bi = 0; bi < buildingBoxes.length; bi++) {
          const b = buildingBoxes[bi];
          if (sampleV.y < roofTops[bi] + 1 && insideBox({ x: sampleV.x, z: sampleV.z }, b, 0.4)) {
            best = Math.min(best, (s - 1) / 14);
            break;
          }
        }
        // 가로등·눈사람 같은 가는 기둥도 카메라 앞을 막지 않게
        if (best === 1 && s > 3 && sampleV.y < 4.8) {
          for (const c of thinPosts) {
            if (Math.hypot(sampleV.x - c.x, sampleV.z - c.z) < c.r + 0.45) {
              best = (s - 1) / 14;
              break;
            }
          }
        }
        if (best < 1) break;
      }
      if (best < 1) out.lerpVectors(lookAt, out, Math.max(0.18, best));
      const d = Math.hypot(out.x, out.z);
      if (d > BOUNDARY + 25) out.multiplyScalar((BOUNDARY + 25) / d);
      out.y = Math.max(out.y, 0.6);
    } else {
      clampInRoom(rooms[area], out);
      // 벽에 막혀 가까워지면 높이도 낮춰 위에서 내려다보지 않게
      const hdist = Math.hypot(out.x - lookAt.x, out.z - lookAt.z);
      out.y = Math.min(out.y, lookAt.y + 0.4 + hdist * 0.5);
    }
    return out;
  }

  // ---------- 시작 연출 ----------
  let introT = opts.reducedMotion ? 1 : 0;
  const introFrom = { pos: new THREE.Vector3(26, 34, 78), look: new THREE.Vector3(0, 5, 0) };

  // ---------- 상태 갱신 ----------
  const timer = new THREE.Timer();
  timer.connect(document);
  let now = 0;
  let nextFirework = 22;
  let bulbTick = 0;
  let bulbMode = 0;
  let fpsFrames = 0;
  let fpsTime = 0;
  let fps = 0;
  let raf = 0;
  let disposed = false;
  let lightTick = 0;
  let readySent = false;
  let introDoneSent = false;
  let updateMs = 0;

  function updatePlayer(dt: number) {
    let ix = joy.x;
    let iy = joy.y;
    if (keys.has("w") || keys.has("arrowup")) iy += 1;
    if (keys.has("s") || keys.has("arrowdown")) iy -= 1;
    if (keys.has("a") || keys.has("arrowleft")) ix -= 1;
    if (keys.has("d") || keys.has("arrowright")) ix += 1;
    const mag = Math.min(1, Math.hypot(ix, iy));
    if (photo || fading || introT < 1) ix = iy = 0;
    const run = keys.has("shift") || runToggle || Math.hypot(joy.x, joy.y) > 0.92;
    const speed = (run ? RUN : WALK) * (photo || fading || introT < 1 ? 0 : mag);
    let dx = 0;
    let dz = 0;
    if (mag > 0.05) {
      const fx = -Math.sin(cam.yaw);
      const fz = -Math.cos(cam.yaw);
      const rx = Math.cos(cam.yaw);
      const rz = -Math.sin(cam.yaw);
      const n = Math.hypot(ix, iy) || 1;
      dx = ((fx * iy + rx * ix) / n) * speed;
      dz = ((fz * iy + rz * ix) / n) * speed;
    }
    const k = 1 - Math.exp(-dt * (mag > 0.05 ? 9 : 12));
    vel.x += (dx - vel.x) * k;
    vel.y += (dz - vel.y) * k;
    const next = { x: pos.x + vel.x * dt, z: pos.z + vel.y * dt };
    let r: Vec2;
    if (area === "out") r = resolve(next, PLAYER_R, outColliders, BOUNDARY);
    else {
      const room = rooms[area];
      r = resolve(next, PLAYER_R, room.colliders, 1e6);
      r.x = clamp(r.x, room.origin.x - room.hw + PLAYER_R, room.origin.x + room.hw - PLAYER_R);
      r.z = clamp(r.z, room.origin.z - room.hd + PLAYER_R, room.origin.z + room.hd - PLAYER_R);
    }
    const moved = Math.hypot(r.x - pos.x, r.z - pos.z);
    pos.x = r.x;
    pos.z = r.z;
    moveSpeed = moved / Math.max(dt, 1e-4);
    const sp = Math.hypot(vel.x, vel.y);
    if (sp > 0.3) facing = angleLerp(facing, Math.atan2(vel.x, vel.y), 1 - Math.exp(-dt * 12));
    if (photo) facing = angleLerp(facing, cam.yaw, 1 - Math.exp(-dt * 6));
    player.root.position.set(pos.x, 0, pos.z);
    player.root.rotation.y = facing;
    player.pose = photo ? pose : "none";
    player.wave = photo && pose === "wave" ? 1 : 0;
    animateRig(player, dt, photo ? 0 : moveSpeed / WALK, now);
    if (area === "out" && moveSpeed > 0.5) {
      footDist += moved;
      if (footDist > 0.62) {
        footDist = 0;
        stepPrint();
      }
    }
  }

  function updateNpcs(dt: number) {
    let closest: Npc | null = null;
    let closestD = 4.2;
    for (const n of npcs) {
      const p = n.rig.root.position;
      const d = Math.hypot(p.x - pos.x, p.z - pos.z);
      // 멀리 있는 사람은 숨기고, 그림자는 가까운 사람만(그리기 호출 줄이기)
      const dc = Math.hypot(p.x - camera.position.x, p.z - camera.position.z);
      n.rig.root.visible = area === "out" && dc < 42;
      const shadow = dc < 18;
      if (n.rig.root.userData.shadow !== shadow) {
        n.rig.root.userData.shadow = shadow;
        n.rig.root.traverse((o) => ((o as THREE.Mesh).castShadow = shadow));
      }
      const nearMe = area === "out" && d < 4.2;
      if (nearMe && d < closestD) {
        closest = n;
        closestD = d;
      }
      let speed = 0;
      if (n.loop && !nearMe) {
        const a = n.loop[n.seg];
        const b = n.loop[(n.seg + 1) % n.loop.length];
        const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        n.t += (n.speed * dt) / len;
        if (n.t >= 1) {
          n.t = 0;
          n.seg = (n.seg + 1) % n.loop.length;
        }
        p.x = a.x + (b.x - a.x) * n.t;
        p.z = a.z + (b.z - a.z) * n.t;
        n.rig.root.rotation.y = angleLerp(n.rig.root.rotation.y, Math.atan2(b.x - a.x, b.z - a.z), 1 - Math.exp(-dt * 6));
        speed = n.rig.kind === "reindeer" ? 0.7 : n.speed / WALK;
      } else if (nearMe && n.rig.kind !== "reindeer") {
        n.rig.root.rotation.y = angleLerp(n.rig.root.rotation.y, Math.atan2(pos.x - p.x, pos.z - p.z), 1 - Math.exp(-dt * 5));
      } else if (!n.loop) {
        n.rig.root.rotation.y = angleLerp(n.rig.root.rotation.y, n.home.yaw, 1 - Math.exp(-dt * 2));
      }
      const wantWave = nearMe && n.rig.kind !== "reindeer" ? 1 : 0;
      n.rig.wave += (wantWave - n.rig.wave) * (1 - Math.exp(-dt * 6));
      if (n.sway !== undefined) {
        n.rig.body.rotation.z = Math.sin(now * 2.2 + n.sway) * 0.08;
        n.rig.body.position.y = Math.abs(Math.sin(now * 2.2 + n.sway)) * 0.04;
      }
      if (n.sway === undefined) animateRig(n.rig, dt, speed, now + p.x);
      else if (n.rig.scarf) n.rig.scarf.rotation.x = 0.15 + Math.sin(now * 3 + n.sway) * 0.06;
      if (n.bubble) n.bubble.visible = false;
    }
    if (closest && !photo) {
      const b = bubbleFor(closest);
      b.visible = true;
      const p = closest.rig.root.position;
      b.position.set(p.x, (closest.rig.kind === "reindeer" ? 3.1 : 2.75) * closest.rig.root.scale.y + 0.42, p.z);
    }
  }

  function updateInteract() {
    let best: Interactable | null = null;
    let bestD = Infinity;
    if (!photo && !fading) {
      for (const it of interactables()) {
        const d = Math.hypot(it.x - pos.x, it.z - pos.z);
        if (d < it.r && d < bestD) {
          best = it;
          bestD = d;
        }
      }
    }
    if (best !== near) {
      near = best;
      opts.onNear(best);
    }
    marker.visible = ring.visible = !!near;
    if (near) {
      const inside = area !== "out";
      const h = inside ? 2.0 : near.kind === "tree" ? 3.4 : near.kind === "santa" ? 3.0 : 2.9;
      marker.scale.set(inside ? 0.55 : 1, inside ? 0.8 : 1.5, inside ? 0.55 : 1);
      marker.position.set(near.x, h + Math.sin(now * 3) * 0.12, near.z);
      marker.rotation.y = now * 2;
      ring.position.set(near.x, 0.04, near.z);
      ring.scale.setScalar(1 + Math.sin(now * 4) * 0.06);
    }
  }

  function updateCollect() {
    if (area !== "out") return;
    STAMPS.forEach((s, i) => {
      if (stampDone.has(s.id)) return;
      if (Math.hypot(s.x - pos.x, s.z - pos.z) < 1.9) {
        stampDone.add(s.id);
        (stampMeshes[i].material as THREE.MeshBasicMaterial).color.set("#ffd572");
        sparkle(new THREE.Vector3(s.x, 1.8, s.z), "#ffd572");
        opts.onStamp(s.id, stampDone.size, STAMPS.length);
        if (stampDone.size === STAMPS.length) {
          opts.onCelebrate();
          fireworks(3);
          paradeT = 0;
        }
      }
    });
    flakePos.forEach((p, i) => {
      if (got.has(i)) return;
      if (Math.hypot(p.x - pos.x, p.z - pos.z) < 1.25) {
        got.add(i);
        sparkle(new THREE.Vector3(p.x, 1.2, p.z));
        refreshFlakeHalo();
        opts.onCollect(i, got.size, flakePos.length);
      }
    });
  }

  function updateAmbient(dt: number) {
    // 회전목마
    carousel.rotor.rotation.y += dt * 0.45;
    carousel.horses.forEach((h, i) => (h.position.y = 1.7 + Math.sin(now * 2.4 + i * 1.1) * 0.3));
    // 기차
    trainA += dt * 0.085;
    train.children.forEach((car, i) => {
      const a = trainA - i * (2.6 / TRAIN_R);
      car.position.set(Math.sin(a) * TRAIN_R, 0.12, Math.cos(a) * TRAIN_R);
      car.rotation.y = a + Math.PI / 2;
    });
    // 굴뚝 연기
    const smokeRate = quality.smoke * (opts.reducedMotion ? 0.3 : 1);
    if (smokeRate > 0) {
      chimneys.forEach((c, i) => {
        smokeTimers[i] -= dt * smokeRate;
        if (smokeTimers[i] <= 0) {
          smokeTimers[i] = 0.55 + Math.random() * 0.3;
          smoke.emit(c, new THREE.Vector3(0.35 + Math.random() * 0.25, 0.9 + Math.random() * 0.3, (Math.random() - 0.5) * 0.3), new THREE.Color("#d9deef"), 0.9, 4.5, 0.55);
        }
      });
      if (chimneys.length && Math.random() < dt * 3 * smokeRate) {
        const c = train.children[0].position;
        smoke.emit(new THREE.Vector3(c.x, 2.6, c.z), new THREE.Vector3(0, 1.2, 0), new THREE.Color("#c9cfe0"), 0.7, 2.5, 0.6);
      }
    }
    smoke.update(dt, (k) => (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85) * 0.5);
    // 트리 전구: 모드가 바뀌며 빛남
    bulbTick += dt;
    if (bulbTick > 0.12) {
      bulbTick = 0;
      if (Math.floor(now / 9) % 3 !== bulbMode) bulbMode = Math.floor(now / 9) % 3;
      const c = new THREE.Color();
      treeBulbIdx.forEach((bi, j) => {
        const base = props.bulbs[bi].color;
        let k = 1;
        if (bulbMode === 0) k = 0.55 + 0.45 * Math.sin(now * 3 + j * 0.7);
        else if (bulbMode === 1) k = (Math.floor(now * 6) + j) % 4 === 0 ? 1.3 : 0.45;
        else k = 0.6 + 0.4 * Math.sin(now * 2 - props.bulbs[bi].p.y * 1.2);
        if (opts.reducedMotion) k = 0.9;
        c.copy(base).multiplyScalar(k);
        bulbs.setColorAt(bi, c);
        bulbHaloCol.set([c.r, c.g, c.b], j * 3);
      });
      if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
      (bulbHaloGeo.getAttribute("color") as THREE.BufferAttribute).needsUpdate = true;
    }
    starHalo.scale.setScalar(5 + Math.sin(now * 2) * 0.6);
    ornGroup.children.forEach((o, i) => (o.rotation.y = Math.sin(now * 1.5 + i) * 0.4));
    // 수집품
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    flakePos.forEach((p, i) => {
      q.setFromAxisAngle(UP, now * 1.6 + i);
      const s = got.has(i) ? 0 : 1;
      m.compose(new THREE.Vector3(p.x, 1.2 + Math.sin(now * 2 + i) * 0.18, p.z), q, new THREE.Vector3(s, s * 1.4, s * 0.5));
      flakes.setMatrixAt(i, m);
    });
    flakes.instanceMatrix.needsUpdate = true;
    stampMeshes.forEach((s, i) => (s.rotation.z = now * 0.8 + i));
    // 눈
    if (snow.visible) {
      const n = snowGeo.drawRange.count;
      const wind = Math.sin(now * 0.3) * 0.6;
      for (let i = 0; i < n; i++) {
        const j = i * 3;
        snowPos[j + 1] -= dt * (1.1 + (i % 5) * 0.18);
        snowPos[j] += dt * (wind + Math.sin(now + i) * 0.25);
        if (snowPos[j + 1] < 0) snowPos[j + 1] += SNOW_BOX.h;
        // 카메라 주변 상자 안으로 감싸기
        const rx = snowPos[j] - lookAt.x;
        const rz = snowPos[j + 2] - lookAt.z;
        if (rx > SNOW_BOX.w / 2) snowPos[j] -= SNOW_BOX.w;
        else if (rx < -SNOW_BOX.w / 2) snowPos[j] += SNOW_BOX.w;
        if (rz > SNOW_BOX.w / 2) snowPos[j + 2] -= SNOW_BOX.w;
        else if (rz < -SNOW_BOX.w / 2) snowPos[j + 2] += SNOW_BOX.w;
      }
      (snowGeo.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    }
    // 등불
    lanternHaloPos.fill(-999);
    const lm = new THREE.Matrix4();
    for (let i = lanternList.length - 1; i >= 0; i--) {
      const l = lanternList[i];
      l.t += dt;
      l.p.y += dt * 0.9;
      l.p.x += Math.sin(now * 0.5 + l.seed) * dt * 0.4;
      l.p.z += Math.cos(now * 0.4 + l.seed) * dt * 0.3;
      if (l.p.y > 90) lanternList.splice(i, 1);
    }
    lanternList.forEach((l, i) => {
      lm.makeTranslation(l.p.x, l.p.y, l.p.z);
      lanterns.setMatrixAt(i, lm);
      lanternHaloPos.set([l.p.x, l.p.y, l.p.z], i * 3);
    });
    lanterns.count = lanternList.length;
    lanterns.instanceMatrix.needsUpdate = true;
    (lanternHaloGeo.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
    updateWishLamps(dt);
    // 새해 등불 축제: 광장 둘레에서 등불이 계속 떠오름
    if (newYear && area === "out") {
      festivalT -= dt;
      if (festivalT <= 0) {
        festivalT = opts.reducedMotion ? 3 : 0.9;
        const a = Math.random() * Math.PI * 2;
        const d = 4 + Math.random() * 14;
        launchLanternAt(new THREE.Vector3(Math.sin(a) * d, 1.6, Math.cos(a) * d));
      }
    }
    // 불꽃놀이
    if (!opts.reducedMotion && now > nextFirework) {
      nextFirework = now + 75;
      fireworks(1);
      if (Math.floor(now / 75) % 2 === 0) paradeT = 0;
    }
    while (fireworkQueue.length && fireworkQueue[0] <= now) {
      fireworkQueue.shift();
      launchRocket();
    }
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.fuse -= dt;
      r.v.y -= 9 * dt;
      r.p.addScaledVector(r.v, dt);
      sparks.emit(r.p, new THREE.Vector3(0, -2, 0), r.color, 0.6, 0.4);
      if (r.fuse <= 0) {
        burst(r.p, r.color);
        rockets.splice(i, 1);
      }
    }
    sparks.update(dt, (k) => (k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3));
    // 하늘 썰매
    if (paradeT >= 0) {
      paradeT += dt;
      const T = 22;
      const k = paradeT / T;
      if (k >= 1) {
        paradeT = -1;
        skySleigh.visible = false;
      } else {
        skySleigh.visible = true;
        const a = -1.2 + k * Math.PI * 1.4;
        skySleigh.position.set(Math.cos(a) * 55, 26 + Math.sin(k * Math.PI) * 8, -10 + Math.sin(a) * 45);
        skySleigh.rotation.y = -a;
        (skySleigh.userData.deer as Rig[]).forEach((r, i) => animateRig(r, dt, 1.4, now + i));
        const s = skySleigh.userData.santa as Rig;
        animateRig(s, dt, 0, now);
        if (Math.random() < dt * 30) sparks.emit(skySleigh.position, new THREE.Vector3(0, -1, 0), FW_COLORS[0], 0.8, 1.2);
      }
    }
    // 실내 불빛 일렁임 / 바깥 따뜻한 빛 하나는 가까운 가게로
    lightTick += dt;
    if (area === "out" && lightTick > 0.5) {
      lightTick = 0;
      let best = BUILDINGS[1];
      let bd = Infinity;
      for (const b of BUILDINGS.slice(1)) {
        const dp = doorPoint(b, 1.5);
        const d = Math.hypot(dp.x - pos.x, dp.z - pos.z);
        if (d < bd) {
          bd = d;
          best = b;
        }
      }
      const dp = doorPoint(best, 1.8);
      warm[2].position.set(dp.x, 3.2, dp.z);
    }
    if (area !== "out") warm.forEach((w, i) => w.intensity > 0 && (w.intensity = 13 + Math.sin(now * 7 + i * 2) * 0.6));
  }

  function updateCamera(dt: number) {
    const k = 1 - Math.exp(-dt * 10);
    cam.yaw = angleLerp(cam.yaw, camTarget.yaw, k);
    if (skyLook > 0) skyLook -= dt;
    cam.pitch += ((skyLook > 0 ? -0.04 : camTarget.pitch) - cam.pitch) * k;
    cam.dist += (camTarget.dist - cam.dist) * k;
    const target = new THREE.Vector3(pos.x, area === "out" ? 1.7 : 1.5, pos.z);
    lookAt.lerp(target, 1 - Math.exp(-dt * 8));
    desiredCamera(tmpV);
    camPos.lerp(tmpV, introT < 1 ? 1 : 1 - Math.exp(-dt * 12));
    if (introT < 1) {
      introT = Math.min(1, introT + dt / 3.2);
      const e = easeInOutCubic(introT);
      camera.position.lerpVectors(introFrom.pos, camPos, e);
      const lk = new THREE.Vector3().lerpVectors(introFrom.look, lookAt, e);
      camera.lookAt(lk);
    } else {
      camera.position.copy(camPos);
      camera.lookAt(lookAt);
    }
    // 그림자 상자를 플레이어 주변으로
    moonLight.position.set(pos.x - 20, 40, pos.z - 18);
    moonLight.target.position.set(pos.x, 0, pos.z);
    // 실내에서는 문 쪽에서 빛이 오도록
    if (area !== "out") {
      const r = rooms[area];
      moonLight.position.set(r.origin.x - 4, 20, r.origin.z + 8);
      moonLight.target.position.set(r.origin.x, 0, r.origin.z);
    }
  }

  function frame() {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    timer.update();
    const rawDt = timer.getDelta();
    const dt = Math.min(0.05, rawDt);
    now += dt;
    const t0 = performance.now();
    updatePlayer(dt);
    updateNpcs(dt);
    updateInteract();
    updateCollect();
    updateAmbient(dt);
    updateCamera(dt);
    remotes.update(dt, performance.now(), camera, pos, governor.level, area === "out");
    updateMs += (performance.now() - t0 - updateMs) * 0.05;
    if (useBloom && composer && area === "out") composer.render();
    else renderer.render(scene, camera);
    if (!readySent) {
      readySent = true;
      opts.onProgress?.(100);
      opts.onReady();
    }
    if (!introDoneSent && introT >= 1) {
      introDoneSent = true;
      opts.onIntroDone?.();
    }
    fpsFrames++;
    fpsTime += rawDt;
    if (fpsTime >= 1) {
      fps = fpsFrames / fpsTime;
      fpsFrames = 0;
      fpsTime = 0;
      opts.onFps?.(fps, governor.level);
    }
    const ev = opts.fixedLevel === undefined ? governor.tick(rawDt) : null;
    if (ev === "down" || ev === "up") applyQuality(governor.level);
    if (ev === "fallback") opts.onSlow();
  }

  // ---------- 사진 ----------
  async function capture(plain = false): Promise<Blob> {
    const prevAspect = camera.aspect;
    const prevFov = camera.fov;
    const prevRatio = renderer.getPixelRatio();
    const hidden = [marker, ring, ...npcs.map((n) => n.bubble).filter(Boolean), ...remotes.overlays()] as THREE.Object3D[];
    if (plain) hidden.push(...(wishLamps.map((l) => l.label).filter(Boolean) as THREE.Object3D[]), ...(sign ? [sign] : []));
    const vis = hidden.map((o) => o.visible);
    hidden.forEach((o) => (o.visible = false));
    renderer.setPixelRatio(1);
    renderer.setSize(STORY.width / 2, STORY.height / 2, false);
    camera.aspect = 9 / 16;
    camera.fov = 60;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    const out = document.createElement("canvas");
    out.width = STORY.width;
    out.height = STORY.height;
    const g = out.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(renderer.domElement, 0, 0, STORY.width, STORY.height);
    hidden.forEach((o, i) => (o.visible = vis[i]));
    renderer.setPixelRatio(prevRatio);
    camera.aspect = prevAspect;
    camera.fov = prevFov;
    resize();
    if (plain) return await new Promise<Blob>((res, rej) => out.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), "image/png"));
    const grad = g.createLinearGradient(0, STORY.height * 0.62, 0, STORY.height);
    grad.addColorStop(0, "rgba(7,11,29,0)");
    grad.addColorStop(1, "rgba(7,11,29,0.55)");
    g.fillStyle = grad;
    g.fillRect(0, STORY.height * 0.62, STORY.width, STORY.height * 0.38);
    const y = brandBaseline();
    g.textAlign = "center";
    g.shadowColor = "rgba(0,0,0,0.45)";
    g.shadowBlur = 12;
    g.fillStyle = "#ffe7b0";
    g.font = `700 40px ${CAPTION_FONT}`;
    g.fillText(`✦ ${dict[opts.lang].site.name}`, STORY.width / 2, y);
    g.shadowBlur = 0;
    g.fillStyle = "rgba(255,246,229,0.75)";
    g.font = `500 26px ${CAPTION_FONT}`;
    g.fillText(dict[opts.lang].world.caption, STORY.width / 2, y + 42);
    return await new Promise<Blob>((res, rej) => out.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), "image/png"));
  }

  applyQuality(governor.level);
  camPos.copy(desiredCamera(new THREE.Vector3()));
  frame();

  function dispose() {
    disposed = true;
    remotes.dispose();
    cancelAnimationFrame(raf);
    ro.disconnect();
    timer.dispose();
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onBlur);
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("pointerup", onUp);
    canvas.removeEventListener("pointercancel", onUp);
    canvas.removeEventListener("wheel", onWheel);
    const shared = new Set<THREE.BufferGeometry>(Object.values(G));
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry && !shared.has(m.geometry)) m.geometry.dispose();
    });
    disposables.forEach((d) => d.dispose());
    composer?.dispose();
    renderer.dispose();
  }

  return {
    setMove: (x, y) => joy.set(clamp(x, -1, 1), clamp(y, -1, 1)),
    setInputEnabled: (on) => {
      inputOn = on;
      if (!on) {
        keys.clear();
        joy.set(0, 0);
      }
    },
    setRun: (on) => (runToggle = on),
    interact,
    setPhotoMode: (on) => {
      photo = on;
      if (on) {
        camTarget = { yaw: facing, pitch: 0.16, dist: 5.4 };
      } else {
        camTarget = { yaw: facing - Math.PI, pitch: area === "out" ? 0.36 : 0.42, dist: area === "out" ? 8.5 : 5.2 };
        pose = "none";
      }
    },
    setPose: (p) => (pose = p),
    capture,
    launchLantern: () => launchLanternAt(new THREE.Vector3(pos.x + Math.sin(facing) * 0.8, 2.2, pos.z + Math.cos(facing) * 0.8)),
    launchWish,
    setSavedWishes,
    setSign: (text) => setSign(text),
    lookUp: (seconds) => {
      skyLook = Math.max(0, seconds);
    },
    setOrnaments,
    fireworks: () => {
      fireworks(1);
      paradeT = 0;
    },
    remote: {
      setAll: remotes.setAll,
      add: remotes.add,
      remove: remotes.remove,
      moves: remotes.moves,
      say: remotes.say,
      clear: remotes.clear,
      stats: remotes.stats,
      size: remotes.size,
      drawn: remotes.drawn,
    },
    teleport: (x, z, yaw) => {
      pos.set(x, 0, z);
      if (yaw !== undefined) {
        facing = yaw;
        cam.yaw = camTarget.yaw = yaw - Math.PI;
      }
      vel.set(0, 0);
      lookAt.set(x, 1.7, z);
      introT = 1;
      camPos.copy(desiredCamera(new THREE.Vector3()));
    },
    setView: (yaw, pitch, dist) => {
      cam = { yaw, pitch, dist };
      camTarget = { ...cam };
      introT = 1;
      camPos.copy(desiredCamera(new THREE.Vector3()));
    },
    state: () => ({
      x: pos.x,
      z: pos.z,
      yaw: facing,
      area,
      near: near?.id ?? null,
      level: governor.level,
      fps,
      stamps: [...stampDone],
      collected: got.size,
      speed: moveSpeed,
      ready: readySent && introT >= 1,
      introDone: introT >= 1,
      updateMs,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    }),
    dispose,
  };
}
