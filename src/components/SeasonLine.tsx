"use client";

import Link from "next/link";
import { useLiveSeason, useMinuteClock } from "./SeasonProvider";
import { useI18n } from "@/i18n/client";
import { countdownToNewYear } from "@/lib/season";

/** 연말 모드 첫 화면 한 줄: 12/26~31은 새해까지 남은 시간, 소원등 띄우기 버튼 */
export default function SeasonLine({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  const season = useLiveSeason();
  const now = useMinuteClock();
  if (season === "christmas") return null;
  const cd = now === null ? null : countdownToNewYear(now);
  return (
    <div className={`flex flex-col items-center gap-2 ${compact ? "mb-3" : "mt-4"}`} data-season-line={season}>
      {season === "yearend" && cd && (
        <p className="rounded-full bg-night-950/60 px-3 py-1 text-xs text-cream/85" data-newyear-countdown>
          {t.season.countdown(cd)}
        </p>
      )}
      {season === "newyear" && <p className="rounded-full bg-night-950/60 px-3 py-1 text-xs text-cream/85">{t.season.newYearNote}</p>}
      <Link
        href="/world?wish=1"
        className="pointer-events-auto inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#ffb45c]/50 bg-night-950/70 px-4 text-sm font-semibold text-[#ffd59a]"
        data-season-lantern
      >
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
          <path d="M7 5h10l-2 14H9z" fill="#ffb45c" />
          <path d="M9 2h6M10 21h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        {t.season.lanternCta}
      </Link>
    </div>
  );
}
