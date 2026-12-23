/**
 * 걸어 다니는 마을의 품질 단계. 프레임이 떨어지면 위에서부터 한 단계씩 내려가며
 * 눈 입자 → 굴뚝 연기 → 그림자 → 후처리(블룸) 순서로 줄입니다.
 * 블룸은 데스크톱의 높은 단계에서만 켜고, 휴대폰은 처음부터 가벼운 단계로 시작합니다.
 */
export type WorldQuality = {
  level: number;
  pixelRatio: number;
  /** 눈 입자 비율(0~1) */
  snow: number;
  /** 굴뚝 연기 비율(0~1) */
  smoke: number;
  shadows: boolean;
  /** 후처리(블룸) 허용. 실제로는 데스크톱일 때만 켬 */
  post: boolean;
  /** 그림자 지도 크기 */
  shadowMap: number;
};

export const WORLD_QUALITY: readonly WorldQuality[] = [
  { level: 0, pixelRatio: 1, snow: 0.2, smoke: 0, shadows: false, post: false, shadowMap: 0 },
  { level: 1, pixelRatio: 1.25, snow: 0.35, smoke: 0.3, shadows: false, post: true, shadowMap: 0 },
  { level: 2, pixelRatio: 1.5, snow: 0.5, smoke: 0.5, shadows: true, post: true, shadowMap: 1024 },
  { level: 3, pixelRatio: 1.5, snow: 0.6, smoke: 1, shadows: true, post: true, shadowMap: 1024 },
  { level: 4, pixelRatio: 1.75, snow: 1, smoke: 1, shadows: true, post: true, shadowMap: 2048 },
];

export const WORLD_MAX_LEVEL = WORLD_QUALITY.length - 1;
/** 눈 입자 최대 개수 */
export const SNOW_MAX = 1800;

/** 시작 단계: 휴대폰(굵은 포인터·작은 화면)은 2, 코어가 적으면 1, 데스크톱은 4 */
export function initialWorldLevel(d: { coarse: boolean; dpr: number; cores?: number; small: boolean }): number {
  if (d.cores !== undefined && d.cores <= 4) return 1;
  if (d.coarse || d.small) return 2;
  return d.dpr > 2 ? 3 : 4;
}

/** 블룸은 데스크톱의 post 단계에서만 */
export function bloomOn(q: WorldQuality, desktop: boolean) {
  return desktop && q.post && q.level >= 1;
}
