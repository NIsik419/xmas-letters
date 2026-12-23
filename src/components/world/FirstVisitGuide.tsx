"use client";

import { useI18n } from "@/i18n/client";

type Props = {
  open: boolean;
  touch: boolean;
  onDismiss: () => void;
};

/**
 * 첫 방문 시 한 번 짧게 보여 주는 조작 안내 카드.
 * PC는 WASD·Shift·E, 휴대폰은 조이스틱·화면 끌기·버튼 탭을 안내하며
 * 하단 상호작용 버튼·조이스틱을 가리지 않는 상단 중앙에 띄웁니다.
 */
export default function FirstVisitGuide({ open, touch, onDismiss }: Props) {
  const { t } = useI18n();
  if (!open) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-[max(calc(env(safe-area-inset-top)+118px),122px)] z-20 flex justify-center px-4 sm:top-20"
      data-world-guide
    >
      <div
        role="region"
        aria-label={t.world.guideTitle}
        className="world-celebrate-in pointer-events-auto w-full max-w-[336px] rounded-2xl border border-glow-soft/30 bg-night-950/88 px-4 py-3.5 text-cream"
        style={{ boxShadow: "0 10px 26px -8px rgba(4, 8, 22, 0.8)" }}
      >
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <p className="font-serif text-sm font-bold text-glow-soft">✦ {t.world.guideTitle}</p>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-full border border-glow-soft/35 bg-glow/15 px-3 py-1 text-xs font-semibold text-glow-soft hover:bg-glow/25"
            data-guide-dismiss
          >
            {t.world.guideOk}
          </button>
        </div>

        {touch ? (
          <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
            <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white/[0.05] px-2 py-2">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffcf70" strokeWidth="1.8" aria-hidden>
                <circle cx="12" cy="12" r="9" opacity="0.55" />
                <circle cx="14.5" cy="9.5" r="3.5" fill="#fff6e5" stroke="none" />
              </svg>
              <span className="font-semibold text-cream">{t.world.guideJoy}</span>
              <span className="text-cream/65">{t.world.guideWalk}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white/[0.05] px-2 py-2">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffcf70" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4" />
              </svg>
              <span className="font-semibold text-cream">{t.world.guideDrag}</span>
              <span className="text-cream/65">{t.world.guideLook}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white/[0.05] px-2 py-2">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffcf70" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <rect x="4" y="7" width="16" height="10" rx="5" />
                <circle cx="12" cy="12" r="2" fill="#fff6e5" stroke="none" />
              </svg>
              <span className="font-semibold text-cream">{t.world.guideTap}</span>
              <span className="text-cream/65">{t.world.guideInteract}</span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-2 rounded-xl bg-white/[0.05] px-2.5 py-2">
              <span className="inline-flex items-center gap-0.5">
                {["W", "A", "S", "D"].map((k) => (
                  <kbd key={k} className="inline-flex h-5 w-5 items-center justify-center rounded border border-glow-soft/35 bg-night-900 font-sans text-[10px] font-bold text-glow-soft">
                    {k}
                  </kbd>
                ))}
              </span>
              <span className="text-cream/85">{t.world.guideWalk}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/[0.05] px-2.5 py-2">
              <kbd className="inline-flex h-5 min-w-6 items-center justify-center rounded border border-glow-soft/35 bg-night-900 px-1.5 font-sans text-[10px] font-bold text-glow-soft">
                E
              </kbd>
              <span className="text-cream/85">{t.world.guideInteract}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/[0.05] px-2.5 py-2">
              <kbd className="inline-flex h-5 items-center justify-center rounded border border-glow-soft/35 bg-night-900 px-1.5 font-sans text-[10px] font-bold text-glow-soft">
                Shift
              </kbd>
              <span className="text-cream/85">{t.world.guideRun}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/[0.05] px-2.5 py-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffcf70" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4" />
              </svg>
              <span className="text-cream/85">{t.world.guideLook}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
