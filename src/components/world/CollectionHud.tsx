"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";

type Props = {
  stamps: number;
  stampsTotal: number;
  flakes: number;
  flakesTotal: number;
  onOpenCelebration: (kind: "stamps" | "flakes") => void;
};

/**
 * 스탬프 6개 도장 표시 + 눈송이 24개 진행 막대 HUD.
 * 무거운 blur 없이 짙은 밤색 카드와 금빛 테두리로 3D 프레임을 지킵니다.
 */
export default function CollectionHud({ stamps, stampsTotal, flakes, flakesTotal, onOpenCelebration }: Props) {
  const { t } = useI18n();
  const [stampPop, setStampPop] = useState(false);
  const [flakePop, setFlakePop] = useState(false);
  const prev = useRef({ stamps, flakes });

  useEffect(() => {
    let t1 = 0;
    let t2 = 0;
    if (stamps > prev.current.stamps) {
      setStampPop(true);
      t1 = window.setTimeout(() => setStampPop(false), 320);
    }
    if (flakes > prev.current.flakes) {
      setFlakePop(true);
      t2 = window.setTimeout(() => setFlakePop(false), 320);
    }
    prev.current = { stamps, flakes };
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [stamps, flakes]);

  const stampsDone = stamps >= stampsTotal;
  const flakesDone = flakes >= flakesTotal;
  const flakePct = Math.min(100, Math.round((flakes / Math.max(1, flakesTotal)) * 100));

  return (
    <div
      className="pointer-events-auto flex flex-col gap-1.5 rounded-2xl border border-glow-soft/22 bg-night-950/78 px-3 py-2 text-[11px] text-cream/90"
      data-counter="stamps"
    >
      {/* 스탬프 행 */}
      <button
        type="button"
        disabled={!stampsDone}
        onClick={() => stampsDone && onOpenCelebration("stamps")}
        className={`flex items-center gap-2 text-left ${stampPop ? "world-pop" : ""} ${stampsDone ? "cursor-pointer" : "cursor-default"}`}
        aria-label={`${t.world.stamps} ${stamps}/${stampsTotal}`}
      >
        {/* 우표/소인 아이콘 */}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={stampsDone ? "#ffcf70" : "#ffe7b0"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z" fill={stampsDone ? "#ffcf70" : "none"} />
        </svg>
        <div className="flex items-center gap-1" aria-hidden>
          {Array.from({ length: stampsTotal }).map((_, i) => {
            const on = i < stamps;
            return (
              <span
                key={i}
                className={`h-2 w-2 rounded-full border transition-colors ${
                  on ? "border-glow bg-glow" : "border-cream/30 bg-cream/10"
                }`}
              />
            );
          })}
        </div>
        <span className={`ml-auto min-w-[34px] text-right font-semibold tabular-nums ${stampsDone ? "text-glow" : "text-cream/85"}`}>
          {stamps}/{stampsTotal}
        </span>
      </button>

      {/* 눈송이 행 */}
      <button
        type="button"
        disabled={!flakesDone}
        onClick={() => flakesDone && onOpenCelebration("flakes")}
        className={`flex items-center gap-2 text-left ${flakePop ? "world-pop" : ""} ${flakesDone ? "cursor-pointer" : "cursor-default"}`}
        aria-label={`${t.world.flakes} ${flakes}/${flakesTotal}`}
      >
        {/* 눈송이 아이콘 */}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#a6d4ff" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" />
        </svg>
        <div className="h-1.5 w-[68px] overflow-hidden rounded-full bg-cream/15" aria-hidden>
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#8dc5ff] to-[#fff6e5] transition-[width] duration-200 ease-out"
            style={{ width: `${flakePct}%` }}
          />
        </div>
        <span className={`ml-auto min-w-[34px] text-right font-semibold tabular-nums ${flakesDone ? "text-sky-200" : "text-cream/85"}`}>
          {flakes}/{flakesTotal}
        </span>
      </button>
    </div>
  );
}
