import * as THREE from "three";
import type { Move, Person } from "@/lib/chat/protocol";
import { lanternColor } from "@/lib/lantern";
import { paintFlag } from "@/lib/seoul/poster";
import { countryOf } from "@/lib/seoul/countries";
import { CAPTION_FONT } from "@/lib/village3d/textures";
import { animateRig, makePerson, type PersonLook, type Rig } from "./characters";
import {
  BUBBLE_DIST, BUBBLE_MS, LABEL_LIMITS, MAX_AVATARS, TAG_DIST,
  bubbleText, interpDelay, lerpAngle, nearest, pushSample, sampleAt, type Sample,
} from "./remoteInterp";
import { bubbleTexture } from "./textures";

/**
 * 같은 마을에 들어온 다른 사람들. 내 캐릭터와 같은 모델을 쓰고 모자·목도리를 나라 색으로 칠해 구분합니다.
 * 가까운 MAX_AVATARS명만 그리고, 이름표·말풍선은 품질 단계에 따라 수를 줄입니다.
 */
type Remote = {
  p: Person;
  buf: Sample[];
  rig?: Rig;
  tag?: THREE.Sprite;
  bubble?: { sp: THREE.Sprite; until: number; text: string };
  /** 그려지지 않은 지 오래되면 모델을 버림 */
  hiddenSince: number;
  /** 위치가 오는 평균 간격(ms). 사람이 많으면 서버가 간격을 늘리므로 보간 지연을 맞춤 */
  gap: number;
  speed: number;
  lx: number;
  lz: number;
  yaw: number;
  /** 화면에 그린 위치 */
  x: number;
  z: number;
};

const COATS = ["#3f6fb5", "#7a4f8f", "#2e7d57", "#b5892b", "#e0577a", "#4a8f8f", "#8f5a3a", "#5b5fc7", "#c26d2b", "#3b7a9e"];
const PANTS = ["#2f3b66", "#2b2f45", "#3b2f2a", "#3b2f4a"];
const SKINS = ["#f2c9a8", "#e0b08c", "#c99a76", "#a87553", "#8d5e43"];
const HATS: PersonLook["hatKind"][] = ["beanie", "beanie", "earmuff", "bonnet", "top"];

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** 같은 사람은 다시 들어와도 같은 모습(uid로 고름), 모자·목도리는 나라 색 */
export function lookFor(p: { uid: string; country: string }): PersonLook {
  const h = hash(p.uid || "x");
  const c = countryOf(p.country);
  const hat = lanternColor(p.country);
  const other = c?.colors.find((x) => x.toLowerCase() !== hat.toLowerCase()) ?? "#ffffff";
  return {
    coat: COATS[h % COATS.length],
    pants: PANTS[(h >>> 4) % PANTS.length],
    skin: SKINS[(h >>> 8) % SKINS.length],
    hat,
    hatKind: HATS[(h >>> 12) % HATS.length],
    scarf: other,
  };
}

function tagTexture(nick: string, country: string) {
  const c = document.createElement("canvas");
  const h = 72;
  const g0 = c.getContext("2d")!;
  g0.font = `700 40px ${CAPTION_FONT}`;
  const fw = 46;
  const w = Math.ceil(g0.measureText(nick).width) + fw + 52;
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(11, 18, 41, 0.78)";
  g.beginPath();
  g.roundRect(2, 2, w - 4, h - 4, 30);
  g.fill();
  const cc = countryOf(country);
  if (cc) {
    g.save();
    g.beginPath();
    g.roundRect(18, 20, fw, 32, 5);
    g.clip();
    paintFlag(g, cc, 18, 20, fw, 32);
    g.restore();
  } else {
    g.fillStyle = "#ffb45c";
    g.beginPath();
    g.arc(18 + fw / 2, 36, 12, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = "#fff6e5";
  g.font = `700 40px ${CAPTION_FONT}`;
  g.textBaseline = "middle";
  g.fillText(nick, 18 + fw + 12, h / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return { texture: t, aspect: w / h };
}

function sprite(tex: { texture: THREE.Texture; aspect: number }, height: number) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.texture, transparent: true, depthTest: false, fog: false }));
  sp.scale.set(height * tex.aspect, height, 1);
  sp.renderOrder = 19;
  return sp;
}

function disposeSprite(sp: THREE.Sprite) {
  sp.removeFromParent();
  sp.material.map?.dispose();
  sp.material.dispose();
}

function disposeRig(r: Rig) {
  r.root.removeFromParent();
  r.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) m.geometry.dispose(); // 재질은 모든 사람이 함께 씀
  });
}

export type RemoteStats = { total: number; drawn: number; tags: number; bubbles: number };

export type Remotes = {
  setAll: (me: string, list: Person[]) => void;
  add: (p: Person) => void;
  remove: (sid: string) => void;
  moves: (l: Move[]) => void;
  say: (sid: string, text: string) => boolean;
  clear: () => void;
  update: (dt: number, now: number, camera: THREE.Camera, me: { x: number; z: number }, level: number, outdoors: boolean) => void;
  /** 사진 찍을 때 가릴 이름표·말풍선 */
  overlays: () => THREE.Object3D[];
  stats: () => RemoteStats;
  /** 지금 아는 다른 사람 수(그리지 않는 사람 포함) */
  size: () => number;
  /** 테스트·디버그용: 그려진 사람의 화면 위치 */
  drawn: () => Array<{ sid: string; nick: string; x: number; z: number; yaw: number; tag: boolean; bubble: string | null }>;
  dispose: () => void;
};

export function createRemotes(parent: THREE.Object3D, clock: () => number = () => performance.now()): Remotes {
  const people = new Map<string, Remote>();
  let mySid = "";
  let stats: RemoteStats = { total: 0, drawn: 0, tags: 0, bubbles: 0 };

  const drop = (r: Remote) => {
    if (r.rig) disposeRig(r.rig);
    if (r.tag) disposeSprite(r.tag);
    if (r.bubble) disposeSprite(r.bubble.sp);
    r.rig = undefined;
    r.tag = undefined;
    r.bubble = undefined;
  };

  const upsert = (p: Person, snap: boolean) => {
    if (p.sid === mySid) return;
    const now = clock();
    const s: Sample = { t: now, x: p.x, z: p.z, yaw: p.yaw, m: p.m };
    const old = people.get(p.sid);
    if (old) {
      if (old.p.nick !== p.nick || old.p.country !== p.country) {
        drop(old); // 이름·나라가 바뀌면 모습·이름표를 새로
      }
      old.p = p;
      old.buf = snap ? [s] : pushSample(old.buf, s);
      return;
    }
    people.set(p.sid, { p, buf: [s], hiddenSince: now, gap: 125, speed: 0, lx: p.x, lz: p.z, yaw: p.yaw, x: p.x, z: p.z });
  };

  return {
    setAll(me, list) {
      mySid = me;
      const keep = new Set(list.map((p) => p.sid));
      for (const [sid, r] of people) {
        if (!keep.has(sid) || sid === me) {
          drop(r);
          people.delete(sid);
        }
      }
      for (const p of list) upsert(p, true);
    },
    add: (p) => upsert(p, true),
    remove(sid) {
      const r = people.get(sid);
      if (!r) return;
      drop(r);
      people.delete(sid);
    },
    moves(l) {
      const now = clock();
      for (const [sid, x, z, yaw, m] of l) {
        const r = people.get(sid);
        if (!r) continue;
        const prev = r.buf[r.buf.length - 1];
        if (prev && now > prev.t) r.gap += (Math.min(1000, Math.max(60, now - prev.t)) - r.gap) * 0.2;
        r.buf = pushSample(r.buf, { t: now, x, z, yaw, m });
        r.p.x = x;
        r.p.z = z;
      }
    },
    say(sid, text) {
      const r = people.get(sid);
      if (!r) return false;
      const t = bubbleText(text);
      if (r.bubble) disposeSprite(r.bubble.sp);
      const sp = sprite(bubbleTexture(t), 0.62);
      sp.renderOrder = 20;
      sp.visible = false;
      parent.add(sp);
      r.bubble = { sp, until: clock() + BUBBLE_MS, text: t };
      return true;
    },
    clear() {
      for (const r of people.values()) drop(r);
      people.clear();
    },
    update(dt, now, camera, me, level, outdoors) {
      const lim = LABEL_LIMITS[Math.max(0, Math.min(LABEL_LIMITS.length - 1, level))];
      const all = [...people.values()];
      // 그리는 위치를 먼저 구해 가까운 순서로 고름
      for (const r of all) {
        const s = sampleAt(r.buf, now, interpDelay(r.gap));
        r.x = s.x;
        r.z = s.z;
        r.yaw = s.yaw;
      }
      const draw = new Set(outdoors ? nearest(all, me, MAX_AVATARS) : []);
      let tags = 0;
      let bubbles = 0;
      const cx = camera.position.x;
      const cz = camera.position.z;
      const byCam = [...draw].map((r) => ({ r, d: Math.hypot(r.x - cx, r.z - cz) })).sort((a, b) => a.d - b.d);
      for (const r of all) {
        if (r.bubble && now > r.bubble.until) {
          disposeSprite(r.bubble.sp);
          r.bubble = undefined;
        }
        if (draw.has(r)) continue;
        if (r.rig) {
          r.rig.root.visible = false;
          if (r.tag) r.tag.visible = false;
          if (r.bubble) r.bubble.sp.visible = false;
          if (now - r.hiddenSince > 10_000) drop(r);
        }
      }
      for (const { r, d } of byCam) {
        if (!r.rig) {
          r.rig = makePerson(lookFor(r.p));
          r.rig.root.position.set(r.x, 0, r.z);
          r.rig.root.rotation.y = r.yaw;
          r.lx = r.x;
          r.lz = r.z;
          parent.add(r.rig.root);
        }
        const rig = r.rig;
        rig.root.visible = true;
        r.hiddenSince = now;
        // 실제로 그린 거리로 속도를 재서 걷기 동작을 맞춤(달리면 더 빨리)
        const moved = Math.hypot(r.x - r.lx, r.z - r.lz);
        const v = dt > 0 ? moved / dt : 0;
        r.speed += (Math.min(9, v) - r.speed) * (1 - Math.exp(-dt * 10));
        r.lx = r.x;
        r.lz = r.z;
        rig.root.position.set(r.x, 0, r.z);
        rig.root.rotation.y = lerpAngle(rig.root.rotation.y, r.yaw, 1 - Math.exp(-dt * 14));
        animateRig(rig, dt, r.speed < 0.15 ? 0 : r.speed / 4.2, now / 1000);
        const shadow = d < 14;
        if (rig.root.userData.shadow !== shadow) {
          rig.root.userData.shadow = shadow;
          rig.root.traverse((o) => ((o as THREE.Mesh).castShadow = shadow));
        }
        const showTag = d < TAG_DIST && tags < lim.tags;
        if (showTag) {
          if (!r.tag) {
            r.tag = sprite(tagTexture(r.p.nick, r.p.country), 0.34);
            parent.add(r.tag);
          }
          r.tag.position.set(r.x, 2.32, r.z);
          r.tag.visible = true;
          tags++;
        } else if (r.tag) r.tag.visible = false;
        if (r.bubble) {
          const show = d < BUBBLE_DIST && bubbles < lim.bubbles;
          r.bubble.sp.visible = show;
          if (show) {
            r.bubble.sp.position.set(r.x, showTag ? 2.95 : 2.6, r.z);
            bubbles++;
          }
        }
      }
      stats = { total: people.size, drawn: draw.size, tags, bubbles };
    },
    overlays() {
      const out: THREE.Object3D[] = [];
      for (const r of people.values()) {
        if (r.tag) out.push(r.tag);
        if (r.bubble) out.push(r.bubble.sp);
      }
      return out;
    },
    stats: () => stats,
    size: () => people.size,
    drawn() {
      return [...people.values()]
        .filter((r) => r.rig?.root.visible)
        .map((r) => ({ sid: r.p.sid, nick: r.p.nick, x: r.x, z: r.z, yaw: r.rig!.root.rotation.y, tag: !!r.tag?.visible, bubble: r.bubble?.sp.visible ? r.bubble.text : null }));
    },
    dispose() {
      for (const r of people.values()) drop(r);
      people.clear();
    },
  };
}
