/**
 * 다른 사람 아바타 위치 보간. 서버가 0.1초마다 묶어 보내는 위치를 받은 시각과 함께 쌓아 두고,
 * 조금 과거(DELAY)의 위치를 두 표본 사이에서 이어 그려 뚝뚝 끊기지 않게 합니다.
 */
export type Sample = { t: number; x: number; z: number; yaw: number; m: number };

/** 보간 지연. 위치가 초당 8번쯤 오므로 두 표본 이상을 늘 잡을 만큼 */
export const INTERP_DELAY = 220;
/** 위치가 오는 평균 간격에 맞춘 보간 지연(표본 두 개 이상을 늘 잡도록) */
export function interpDelay(gapMs: number): number {
  return Math.min(760, Math.max(INTERP_DELAY, gapMs * 1.7 + 40));
}

/** 마지막 표본 뒤로 앞질러 그리는 최대 시간 */
const EXTRAPOLATE_MAX = 160;
/** 이 이상 한 번에 움직이면(다시 나타남) 이어 그리지 않고 바로 옮김 */
export const SNAP_DIST = 6;
const KEEP = 10;

export function wrapAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

export function lerpAngle(a: number, b: number, k: number): number {
  return a + wrapAngle(b - a) * k;
}

/** 표본 추가. 너무 멀리 튀었으면 지난 표본을 버림 */
export function pushSample(buf: Sample[], s: Sample): Sample[] {
  const last = buf[buf.length - 1];
  if (last && (Math.hypot(s.x - last.x, s.z - last.z) > SNAP_DIST || s.t < last.t)) return [s];
  const out = buf.length >= KEEP ? buf.slice(buf.length - KEEP + 1) : buf.slice();
  out.push(s);
  return out;
}

/** now 시각에 그릴 위치·방향·이동 상태 */
export function sampleAt(buf: Sample[], now: number, delay = INTERP_DELAY): { x: number; z: number; yaw: number; m: number } {
  if (buf.length === 0) return { x: 0, z: 0, yaw: 0, m: 0 };
  const rt = now - delay;
  const first = buf[0];
  if (buf.length === 1 || rt <= first.t) return { x: first.x, z: first.z, yaw: first.yaw, m: buf.length === 1 ? first.m : first.m };
  for (let i = buf.length - 1; i > 0; i--) {
    const a = buf[i - 1];
    const b = buf[i];
    if (rt >= a.t && rt <= b.t) {
      const k = b.t === a.t ? 1 : (rt - a.t) / (b.t - a.t);
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: lerpAngle(a.yaw, b.yaw, k), m: k < 0.5 ? a.m : b.m };
    }
  }
  // 마지막 표본보다 뒤: 움직이던 중이면 잠깐 같은 속도로 이어 감, 아니면 멈춤
  const b = buf[buf.length - 1];
  const a = buf[buf.length - 2];
  const over = rt - b.t;
  if (b.m === 0 || over > EXTRAPOLATE_MAX * 3 || b.t === a.t) return { x: b.x, z: b.z, yaw: b.yaw, m: over > EXTRAPOLATE_MAX * 3 ? 0 : b.m };
  const k = Math.min(over, EXTRAPOLATE_MAX) / (b.t - a.t);
  return { x: b.x + (b.x - a.x) * k, z: b.z + (b.z - a.z) * k, yaw: b.yaw, m: b.m };
}

/** 그릴 사람 고르기: 나와 가까운 순서로 max명 */
export function nearest<T extends { x: number; z: number }>(list: T[], me: { x: number; z: number }, max: number): T[] {
  return list
    .map((p) => ({ p, d: (p.x - me.x) ** 2 + (p.z - me.z) ** 2 }))
    .sort((a, b) => a.d - b.d)
    .slice(0, max)
    .map((e) => e.p);
}

/** 품질 단계별로 동시에 띄울 이름표·말풍선 수(프레임이 떨어지면 이것부터 줄임) */
export const LABEL_LIMITS: readonly { tags: number; bubbles: number }[] = [
  { tags: 3, bubbles: 2 },
  { tags: 6, bubbles: 4 },
  { tags: 10, bubbles: 6 },
  { tags: 14, bubbles: 8 },
  { tags: 20, bubbles: 10 },
];
export const MAX_AVATARS = 30;
/** 이름표는 이 거리(m) 안에서만 */
export const TAG_DIST = 16;
export const BUBBLE_DIST = 30;
export const BUBBLE_MS = 4000;

/** 걷기 상태(0 서 있음, 1 걷기, 2 달리기)로 바꾸기. speed는 m/s */
export function moveState(speed: number): 0 | 1 | 2 {
  if (speed < 0.3) return 0;
  return speed > 5.5 ? 2 : 1;
}

/** 말풍선에 넣을 짧은 글 */
export function bubbleText(text: string, max = 26): string {
  const chars = [...text.replace(/\s+/g, " ").trim()];
  return chars.length > max ? chars.slice(0, max - 1).join("") + "…" : chars.join("");
}
