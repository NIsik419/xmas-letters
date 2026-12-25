"use client";

import Link from "next/link";
import LangToggle from "./LangToggle";
import SeasonLine from "./SeasonLine";
import { useLiveSeason } from "./SeasonProvider";
import { useI18n } from "@/i18n/client";

/**
 * 3D 장면 위에 얹는 UI. 인스타 스토리의 상단(프로필·진행바)·하단(답장 줄) 가림 영역을 피해
 * 제목은 화면 위 약 13%(스토리 1920px 기준 상단 250px), 버튼은 아래 약 15%(하단 300px) 위에 둡니다.
 */
export default function HomeShell({ children, loading = false, hideTitle = false }: { children?: React.ReactNode; loading?: boolean; hideTitle?: boolean }) {
  const { t } = useI18n();
  const season = useLiveSeason();
  const kicker = season === "christmas" ? t.v3d.merry : t.season[season].kicker;
  const tagline = season === "christmas" ? t.site.shortTagline : t.season[season].tagline;
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col" data-season={season}>
      <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-night-950/75 to-transparent" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-night-950/85 via-night-950/40 to-transparent" aria-hidden />
      <header className={`relative px-6 text-center transition-opacity duration-500 ${hideTitle ? "opacity-0" : "opacity-100"}`} style={{ paddingTop: "max(calc(env(safe-area-inset-top) + 12px), 13dvh)" }}>
        <p className="text-xs font-medium tracking-[0.3em] text-glow-soft/80" data-season-kicker>{kicker}</p>
        <h1 className="mt-1 font-serif text-[2.4rem] font-bold leading-tight text-cream drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)]">{t.site.name}</h1>
        <p className="mx-auto mt-1 max-w-[22rem] text-sm text-cream/80 drop-shadow">{tagline}</p>
      </header>
      <div className="pointer-events-auto absolute left-3 top-[max(calc(env(safe-area-inset-top)+10px),12px)]">
        <LangToggle />
      </div>
      <div className="flex-1" />
      <div className="relative mx-auto w-full max-w-[480px] px-5" style={{ paddingBottom: "max(calc(env(safe-area-inset-bottom) + 16px), 15dvh)" }}>
        <SeasonLine compact />
        <div className="pointer-events-auto mb-3 flex min-h-10 flex-wrap items-center justify-center gap-2">
          {loading ? <span className="text-xs text-cream/60">{t.v3d.lighting}</span> : children}
        </div>
        <nav aria-label={t.site.name} className="pointer-events-auto grid grid-cols-2 gap-3">
          <Link href="/card/new" className="btn-primary h-14 text-[17px]">
            {t.landing.makeCard}
          </Link>
          <Link href="/tree/new" className="btn-red h-14 text-[17px]">
            {t.landing.makeTree}
          </Link>
        </nav>
      </div>
    </div>
  );
}
