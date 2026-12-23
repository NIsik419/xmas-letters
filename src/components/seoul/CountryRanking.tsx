"use client";

import Ornament from "../Ornament";
import { countryName } from "@/lib/seoul/countries";
import { useI18n } from "@/i18n/client";

/** 나라 순위(많은 순, 위 5개) */
export default function CountryRanking({ ranking, title, note }: { ranking: Array<{ code: string; count: number }>; title: string; note?: string }) {
  const { t, lang } = useI18n();
  const max = Math.max(1, ...ranking.map((r) => r.count));
  return (
    <section aria-label={title} className="rounded-3xl bg-white/5 p-4" data-ranking>
      <h2 className="mb-3 flex items-center justify-between text-base font-bold text-glow-soft">
        {title}
        {ranking.length > 0 && <span className="text-xs font-normal text-cream/60">{t.seoul.countriesN(ranking.length)}</span>}
      </h2>
      {ranking.length === 0 ? (
        <p className="text-sm text-cream/65">{t.seoul.rankEmpty}</p>
      ) : (
        <ol className="grid gap-2">
          {ranking.slice(0, 5).map((r, i) => (
            <li key={r.code} className="flex items-center gap-3">
              <span className="w-4 text-right text-sm font-bold text-glow">{i + 1}</span>
              <Ornament type="flag" country={r.code} size={28} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{countryName(r.code, lang)}</span>
                <span className="mt-1 block h-1.5 rounded-full bg-white/10">
                  <span className="block h-1.5 rounded-full bg-glow" style={{ width: `${(r.count / max) * 100}%` }} />
                </span>
              </span>
              <span className="text-sm tabular-nums text-cream/80">{t.seoul.rankCount(r.count)}</span>
            </li>
          ))}
        </ol>
      )}
      {note && <p className="mt-3 text-[11px] leading-snug text-cream/45">{note}</p>}
    </section>
  );
}
