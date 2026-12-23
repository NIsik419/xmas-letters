"use client";

import { useI18n } from "@/i18n/client";
import type { Area } from "@/lib/world/engine";

export type DoorPhase = "idle" | "entering" | "closing" | "closed" | "opening";

type Props = {
  phase: DoorPhase;
  target: Area;
};

/**
 * 실내·실외 전환 시 양쪽으로 열리고 닫히는 나무 문 연출.
 * GPU 합성(transform·opacity)만 사용해 3D 프레임 저하를 막습니다.
 */
export default function DoorTransition({ phase, target }: Props) {
  const { t } = useI18n();
  if (phase === "idle") return null;

  const isIndoor = target !== "out";
  const plaque = target === "post" ? t.world.enteringPost : target === "bakery" ? t.world.enteringBakery : t.world.goingOut;
  const seamVisible = phase === "closed" || phase === "opening";
  const woodBg = target === "post" ? "#2d171c" : target === "bakery" ? "#2c1d16" : "#151c38";
  const trimColor = isIndoor ? "rgba(255, 207, 112, 0.48)" : "rgba(184, 214, 255, 0.42)";
  const paneGlow = isIndoor ? "#ffcf70" : "#9fd0ff";

  return (
    <div
      className="world-door-stage pointer-events-none fixed inset-0 z-40 overflow-hidden"
      data-door={phase}
      data-door-target={target}
      aria-hidden
    >
      {/* 문 틈새로 스며 나오는 빛 */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: seamVisible ? (phase === "opening" ? 0 : 0.72) : 0,
          background: isIndoor
            ? "radial-gradient(circle at 50% 50%, rgba(255, 216, 130, 0.65) 0%, rgba(16, 12, 24, 0.85) 68%)"
            : "radial-gradient(circle at 50% 50%, rgba(186, 218, 255, 0.5) 0%, rgba(7, 11, 29, 0.88) 70%)",
        }}
      />

      {/* 왼쪽 문짝 */}
      <div
        className="world-door-leaf world-door-left absolute inset-y-0 left-0 flex w-1/2 items-center justify-end border-r"
        style={{ backgroundColor: woodBg, borderColor: trimColor }}
      >
        <div className="relative flex h-full w-full flex-col justify-between p-5 sm:p-10">
          {/* 위쪽 아치 창문 */}
          <div
            className="mx-auto mt-10 h-[36%] w-[78%] max-w-[220px] rounded-t-full border-2 p-2"
            style={{ borderColor: trimColor, backgroundColor: "rgba(7, 11, 29, 0.35)" }}
          >
            <div
              className="relative h-full w-full rounded-t-full opacity-85"
              style={{
                background: `radial-gradient(circle at 50% 60%, ${paneGlow}55 0%, ${paneGlow}18 70%, transparent 100%)`,
              }}
            >
              <div className="absolute inset-x-0 top-1/2 h-[2px]" style={{ backgroundColor: trimColor }} />
              <div className="absolute inset-y-0 left-1/2 w-[2px]" style={{ backgroundColor: trimColor }} />
            </div>
          </div>
          {/* 아래쪽 몰딩 패널 */}
          <div
            className="mx-auto mb-10 h-[34%] w-[78%] max-w-[220px] rounded-xl border-2"
            style={{ borderColor: trimColor, backgroundColor: "rgba(0, 0, 0, 0.16)" }}
          />
          {/* 문손잡이 */}
          <span
            className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border border-cream/60 bg-glow"
            style={{ boxShadow: "0 0 0 3px rgba(255,207,112,0.18)" }}
          />
        </div>
      </div>

      {/* 오른쪽 문짝 */}
      <div
        className="world-door-leaf world-door-right absolute inset-y-0 right-0 flex w-1/2 items-center justify-start border-l"
        style={{ backgroundColor: woodBg, borderColor: trimColor }}
      >
        <div className="relative flex h-full w-full flex-col justify-between p-5 sm:p-10">
          {/* 위쪽 아치 창문 */}
          <div
            className="mx-auto mt-10 h-[36%] w-[78%] max-w-[220px] rounded-t-full border-2 p-2"
            style={{ borderColor: trimColor, backgroundColor: "rgba(7, 11, 29, 0.35)" }}
          >
            <div
              className="relative h-full w-full rounded-t-full opacity-85"
              style={{
                background: `radial-gradient(circle at 50% 60%, ${paneGlow}55 0%, ${paneGlow}18 70%, transparent 100%)`,
              }}
            >
              <div className="absolute inset-x-0 top-1/2 h-[2px]" style={{ backgroundColor: trimColor }} />
              <div className="absolute inset-y-0 left-1/2 w-[2px]" style={{ backgroundColor: trimColor }} />
            </div>
          </div>
          {/* 아래쪽 몰딩 패널 */}
          <div
            className="mx-auto mb-10 h-[34%] w-[78%] max-w-[220px] rounded-xl border-2"
            style={{ borderColor: trimColor, backgroundColor: "rgba(0, 0, 0, 0.16)" }}
          />
          {/* 문손잡이 */}
          <span
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border border-cream/60 bg-glow"
            style={{ boxShadow: "0 0 0 3px rgba(255,207,112,0.18)" }}
          />
        </div>
      </div>

      {/* 문이 닫혔을 때 중앙에 잠깐 뜨는 장소 명패와 리스 */}
      <div
        className="absolute inset-0 flex items-center justify-center transition-opacity duration-200"
        style={{ opacity: phase === "closed" || phase === "closing" ? 1 : 0 }}
      >
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-glow/70 bg-night-950/92 px-6 py-3 text-center">
          <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
            <circle cx="14" cy="14" r="9.5" fill="none" stroke="#2e7d57" strokeWidth="4.2" />
            <circle cx="14" cy="22.5" r="2.5" fill="#d64545" />
            <circle cx="14" cy="5.2" r="1.6" fill="#ffcf70" />
            <circle cx="6.2" cy="14" r="1.4" fill="#ffcf70" />
            <circle cx="21.8" cy="14" r="1.4" fill="#ffcf70" />
          </svg>
          <p className="font-serif text-base font-bold text-cream">✦ {plaque} ✦</p>
        </div>
      </div>
    </div>
  );
}
