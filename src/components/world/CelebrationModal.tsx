"use client";

import { useEffect } from "react";
import { useI18n } from "@/i18n/client";

type Props = {
  kind: "stamps" | "flakes" | null;
  stampsTotal: number;
  onClose: () => void;
  onPhoto: () => void;
};

/**
 * 스탬프 6곳 또는 눈송이 24개를 모두 모았을 때 뜨는 축하 카드.
 */
export default function CelebrationModal({ kind, stampsTotal, onClose, onPhoto }: Props) {
  const { t } = useI18n();

  useEffect(() => {
    if (!kind) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [kind, onClose]);

  if (!kind) return null;
  const isStamps = kind === "stamps";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-night-950/70 px-5"
      role="dialog"
      aria-modal="true"
      aria-label={isStamps ? t.world.celebrateStampsTitle : t.world.celebrateFlakesTitle}
      data-celebration={kind}
    >
      <div className="world-celebrate-in relative w-full max-w-[332px] rounded-3xl border border-glow/55 bg-gradient-to-b from-[#17224a] to-[#0b1229] p-5 text-center">
        {/* 안쪽 금빛 테두리 */}
        <div className="pointer-events-none absolute inset-2 rounded-[20px] border border-glow-soft/20" aria-hidden />

        {/* 기념 엠블럼 일러스트 */}
        <div className="relative mx-auto mb-3 flex h-20 w-20 items-center justify-center">
          <svg viewBox="0 0 88 88" className="h-20 w-20" aria-hidden>
            {/* 별빛 점 */}
            <circle cx="14" cy="20" r="2.2" fill="#ffe7b0" className="twinkle" />
            <circle cx="74" cy="18" r="2.5" fill="#ffcf70" className="twinkle" style={{ animationDelay: "0.6s" }} />
            <circle cx="72" cy="70" r="2" fill="#9fd0ff" className="twinkle" style={{ animationDelay: "1.1s" }} />
            <circle cx="16" cy="68" r="1.8" fill="#ffe7b0" className="twinkle" style={{ animationDelay: "1.4s" }} />
            {/* 왁스 실 / 눈송이 메달 */}
            <circle cx="44" cy="44" r="29" fill={isStamps ? "#a33a34" : "#22427a"} stroke="#ffcf70" strokeWidth="2.2" />
            <circle cx="44" cy="44" r="23" fill="none" stroke="rgba(255,231,176,0.45)" strokeWidth="1.2" strokeDasharray="3 3" />
            {isStamps ? (
              <path
                d="M44 27l4.6 9.5 10.5 1.4-7.6 7.3 1.9 10.4L44 50.6l-9.4 5 1.9-10.4-7.6-7.3 10.5-1.4z"
                fill="#ffcf70"
              />
            ) : (
              <g stroke="#dff0ff" strokeWidth="2.8" strokeLinecap="round" fill="none">
                <path d="M44 26v36M28.4 35l31.2 18M28.4 53l31.2-18" />
                <path d="M40 30l4 4 4-4M40 58l4-4 4 4" />
              </g>
            )}
          </svg>
        </div>

        <h2 className="relative font-serif text-xl font-bold text-cream">
          {isStamps ? t.world.celebrateStampsTitle : t.world.celebrateFlakesTitle}
        </h2>
        <p className="relative mt-2 text-xs leading-relaxed text-cream/80">
          {isStamps ? t.world.celebrateStampsBody : t.world.celebrateFlakesBody}
        </p>

        {/* 스탬프 6개 완성 인장 줄 */}
        {isStamps && (
          <div className="relative mt-4 flex justify-center gap-2" aria-hidden>
            {Array.from({ length: stampsTotal }).map((_, i) => (
              <span
                key={i}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-glow/75 bg-glow/20 text-xs text-glow"
              >
                ✦
              </span>
            ))}
          </div>
        )}

        <div className="relative mt-5 grid gap-2.5">
          <button
            type="button"
            onClick={onPhoto}
            className="btn-primary h-11 text-sm"
          >
            {t.world.celebratePhoto}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary h-11 text-sm"
          >
            {t.world.celebrateWatch}
          </button>
        </div>
      </div>
    </div>
  );
}
