"use client";

import { useI18n } from "@/i18n/client";

type Props = {
  /** 0~100 진행률 */
  progress: number;
  /** 준비 완료 후 부드럽게 사라질 때 true */
  fading?: boolean;
};

/** /world 로딩 화면: 눈꽃 마을 일러스트와 진행률 막대 */
export default function WorldLoading({ progress, fading = false }: Props) {
  const { t } = useI18n();
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const stages = t.world.loadingStages;
  const stageIdx = clamped >= 95 ? 3 : clamped >= 65 ? 2 : clamped >= 35 ? 1 : 0;
  const stageText = stages[stageIdx] ?? t.world.loading;

  return (
    <div
      className={`fixed inset-0 z-30 flex flex-col items-center justify-center bg-night-900 px-6 transition-opacity duration-300 ${
        fading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      role="status"
      aria-live="polite"
      data-world="loading"
    >
      <div className="flex w-full max-w-[300px] flex-col items-center text-center">
        {/* 눈꽃 마을 밤하늘 삽화 */}
        <svg viewBox="0 0 280 172" className="mb-5 h-auto w-[236px]" aria-hidden>
          <defs>
            <linearGradient id="wl-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#09102b" />
              <stop offset="100%" stopColor="#1b2b5e" />
            </linearGradient>
            <linearGradient id="wl-hill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f4f7ff" />
              <stop offset="100%" stopColor="#c5d3f2" />
            </linearGradient>
            <radialGradient id="wl-win" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#fff4c8" />
              <stop offset="100%" stopColor="#ffb74a" />
            </radialGradient>
            <clipPath id="wl-arch">
              <rect x="16" y="8" width="248" height="156" rx="78" />
            </clipPath>
          </defs>

          <g clipPath="url(#wl-arch)">
            <rect x="16" y="8" width="248" height="156" fill="url(#wl-sky)" />
            {/* 초승달 */}
            <circle cx="72" cy="48" r="20" fill="#ffcf70" opacity="0.12" />
            <path d="M78 35a13 13 0 1 0 9 22 10.5 10.5 0 1 1-9-22z" fill="#fff2c4" />
            {/* 반짝이는 별 */}
            <g fill="#ffe7b0">
              <circle cx="122" cy="34" r="1.8" className="twinkle" />
              <circle cx="196" cy="40" r="2.2" className="twinkle" style={{ animationDelay: "0.7s" }} />
              <circle cx="226" cy="64" r="1.6" className="twinkle" style={{ animationDelay: "1.4s" }} />
              <circle cx="52" cy="76" r="1.5" className="twinkle" style={{ animationDelay: "1.1s" }} />
            </g>
            {/* 먼 산 */}
            <path d="M16 128 L72 90 L132 126 L186 94 L264 128 V164 H16Z" fill="#17244d" />
            {/* 눈 언덕 */}
            <path d="M16 132 Q92 114 150 128 T264 124 V164 H16Z" fill="url(#wl-hill)" />

            {/* 왼쪽 트리 */}
            <g transform="translate(56 76)">
              <path d="M18 0 L34 24 H25 L38 44 H28 L42 64 H-6 L8 44 H-2 L11 24 H2Z" fill="#2e7d57" />
              <path d="M18 0 L34 24 H25 L38 44 H28 L42 64 H18Z" fill="#1d5a3e" opacity="0.45" />
              <rect x="14" y="64" width="8" height="8" fill="#5b3a31" />
              <circle cx="12" cy="32" r="2.4" fill="#ffcf70" className="bulb" />
              <circle cx="25" cy="46" r="2.4" fill="#e8605c" className="bulb" style={{ animationDelay: "0.8s" }} />
              <circle cx="10" cy="54" r="2.2" fill="#9fd0ff" className="bulb" style={{ animationDelay: "1.5s" }} />
              <path d="M18 -6 l1.8 3.6 4 .5-3 2.7.8 3.9-3.6-2-3.6 2 .8-3.9-3-2.7 4-.5z" fill="#ffcf70" />
            </g>

            {/* 가운데 시계탑 우체국 */}
            <g transform="translate(116 44)">
              {/* 시계탑 */}
              <rect x="26" y="16" width="24" height="36" fill="#efd9b8" />
              <path d="M21 18 L38 0 L55 18Z" fill="#a33a34" />
              <path d="M27 12 L38 1 L49 12Z" fill="#f4f7ff" />
              <circle cx="38" cy="30" r="7" fill="#fff3d0" />
              <path d="M38 26 V30 H41" stroke="#2b1f2f" strokeWidth="1.5" strokeLinecap="round" fill="none" />
              {/* 건물 몸체 */}
              <rect x="4" y="48" width="68" height="44" rx="2" fill="#e8cfa8" />
              <path d="M0 50 L10 38 H66 L76 50Z" fill="#a33a34" />
              <path d="M6 42 H70 L73 46 H3Z" fill="#f4f7ff" />
              {/* 따뜻한 창문 */}
              <rect x="12" y="58" width="14" height="16" rx="2" fill="url(#wl-win)" />
              <rect x="50" y="58" width="14" height="16" rx="2" fill="url(#wl-win)" />
              {/* 문 */}
              <path d="M31 92 V68 A7 7 0 0 1 45 68 V92Z" fill="#3a2320" />
              <circle cx="42" cy="79" r="1.4" fill="#ffcf70" />
            </g>

            {/* 오른쪽 작은 가로등 */}
            <g transform="translate(216 92)">
              <rect x="5" y="12" width="3" height="32" fill="#2b3354" />
              <circle cx="6.5" cy="10" r="4.5" fill="#ffe39a" />
              <circle cx="6.5" cy="10" r="10" fill="#ffcf70" opacity="0.22" />
            </g>

            {/* 눈송이 점 */}
            <g fill="#fff6e5" opacity="0.8">
              <circle cx="104" cy="64" r="1.6" />
              <circle cx="182" cy="62" r="1.8" />
              <circle cx="212" cy="84" r="1.4" />
              <circle cx="44" cy="106" r="1.5" />
              <circle cx="146" cy="28" r="1.5" />
            </g>
          </g>

          {/* 아치 프레임 금테 */}
          <rect x="16" y="8" width="248" height="156" rx="78" fill="none" stroke="rgba(255, 224, 158, 0.32)" strokeWidth="1.5" />
        </svg>

        <p className="font-serif text-lg font-bold tracking-tight text-cream">{t.world.loadingTitle}</p>
        <p className="mt-1 text-xs text-cream/70">{stageText}</p>

        {/* 진행률 막대 */}
        <div className="mt-4 w-full">
          <div className="h-2 w-full overflow-hidden rounded-full border border-glow-soft/20 bg-night-950/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#ffbf4d] via-[#ffe08f] to-[#fff6e5] transition-[width] duration-200 ease-out"
              style={{ width: `${clamped}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] tabular-nums text-glow-soft/80">
            <span>{t.site.name}</span>
            <span data-loading-progress>{clamped}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
