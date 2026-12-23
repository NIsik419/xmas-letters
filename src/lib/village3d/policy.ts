/**
 * 3D 첫 화면을 켤지, 품질을 얼마로 둘지 정하는 순수 함수들(테스트 대상).
 * 브라우저 API는 호출하는 쪽에서 읽어서 넘깁니다.
 */

export type Flag = "on" | "off" | null;

/** ?3d=1 → 강제 켜기, ?3d=0 → 강제 끄기 */
export function readFlag(search: string): Flag {
  const v = new URLSearchParams(search).get("3d");
  if (v === "1" || v === "on") return "on";
  if (v === "0" || v === "off") return "off";
  return null;
}

export type DeviceInfo = {
  webgl: boolean;
  cores?: number;
  /** navigator.deviceMemory (GB, 크롬 계열만) */
  memoryGb?: number;
  /** WEBGL_debug_renderer_info 로 얻은 GPU 이름(없으면 빈 문자열) */
  gpu?: string;
  /** 이번 세션에 프레임이 너무 떨어져 2.5D로 내려간 적이 있음 */
  fellBackThisSession?: boolean;
};

export type Decision = { mode: "3d" | "classic"; reason: string; forced: boolean };

const SOFTWARE_GPU = /swiftshader|llvmpipe|softpipe|software|microsoft basic render/i;

export function decideMode(flag: Flag, d: DeviceInfo): Decision {
  if (flag === "off") return { mode: "classic", reason: "flag-off", forced: true };
  if (!d.webgl) return { mode: "classic", reason: "no-webgl", forced: flag === "on" };
  if (flag === "on") return { mode: "3d", reason: "flag-on", forced: true };
  if (d.fellBackThisSession) return { mode: "classic", reason: "slow-before", forced: false };
  if (d.gpu && SOFTWARE_GPU.test(d.gpu)) return { mode: "classic", reason: "software-gpu", forced: false };
  if (d.cores !== undefined && d.cores > 0 && d.cores <= 2) return { mode: "classic", reason: "few-cores", forced: false };
  if (d.memoryGb !== undefined && d.memoryGb > 0 && d.memoryGb < 2) return { mode: "classic", reason: "low-memory", forced: false };
  return { mode: "3d", reason: "ok", forced: false };
}

/** 품질 단계별 설정. 3이 최고. */
export const QUALITY = [
  { level: 0, pixelRatio: 1, snow: 250, bulbs: 40, smoke: 3 },
  { level: 1, pixelRatio: 1.25, snow: 600, bulbs: 90, smoke: 5 },
  { level: 2, pixelRatio: 1.5, snow: 1100, bulbs: 150, smoke: 7 },
  { level: 3, pixelRatio: 1.75, snow: 1600, bulbs: 220, smoke: 8 },
] as const;

export type QualitySettings = (typeof QUALITY)[number];

export function initialQuality(dpr: number, cores?: number): number {
  if (cores !== undefined && cores <= 4) return 1;
  return dpr > 2 ? 2 : 3;
}

/**
 * 프레임 속도 감시. 2초 창마다 평균 FPS를 보고 품질을 내리거나(빠르게), 아주 천천히 올립니다.
 * 최저 품질에서도 오래 느리면 fallback을 요청합니다.
 */
export class FrameGovernor {
  level: number;
  private frames = 0;
  private elapsed = 0;
  private slowWindowsAtBottom = 0;
  private goodWindows = 0;
  constructor(
    start: number,
    private readonly opts = { windowSec: 2, lowFps: 40, highFps: 57, fallbackFps: 22, fallbackWindows: 2 },
    private readonly maxLevel = QUALITY.length - 1,
  ) {
    this.level = Math.max(0, Math.min(maxLevel, start));
  }

  /** dt: 초 단위 프레임 간격. 반환: 변화 이벤트 */
  tick(dt: number): "down" | "up" | "fallback" | null {
    if (!(dt > 0) || dt > 1) return null; // 탭 전환 등으로 생긴 큰 간격은 무시
    this.frames++;
    this.elapsed += dt;
    if (this.elapsed < this.opts.windowSec) return null;
    const fps = this.frames / this.elapsed;
    this.frames = 0;
    this.elapsed = 0;
    if (fps < this.opts.lowFps) {
      this.goodWindows = 0;
      if (this.level > 0) {
        this.level--;
        return "down";
      }
      if (fps < this.opts.fallbackFps) {
        this.slowWindowsAtBottom++;
        if (this.slowWindowsAtBottom >= this.opts.fallbackWindows) return "fallback";
      } else {
        this.slowWindowsAtBottom = 0;
      }
      return null;
    }
    this.slowWindowsAtBottom = 0;
    if (fps >= this.opts.highFps) {
      this.goodWindows++;
      // 오르는 건 천천히: 좋은 창이 3번 연속일 때 한 단계
      if (this.goodWindows >= 3 && this.level < this.maxLevel) {
        this.goodWindows = 0;
        this.level++;
        return "up";
      }
    } else {
      this.goodWindows = 0;
    }
    return null;
  }
}

/** 9:16 캡처 레이아웃(인스타 스토리 1080x1920). 상하 가림 영역을 피해 서비스명 위치를 정합니다. */
export const STORY = {
  width: 1080,
  height: 1920,
  /** 상단 프로필·진행바가 덮는 대략적 높이 */
  topUnsafe: 250,
  /** 하단 답장 입력줄이 덮는 대략적 높이 */
  bottomUnsafe: 300,
};

export function brandBaseline(height = STORY.height): number {
  return height - STORY.bottomUnsafe - 24;
}

export function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}
