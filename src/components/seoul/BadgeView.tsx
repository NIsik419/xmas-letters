"use client";

import Link from "next/link";
import Ornament from "../Ornament";
import PosterButton from "./PosterButton";
import { countryName } from "@/lib/seoul/countries";
import type { Badge } from "@/lib/seoul/badge";
import { ZONES } from "@/lib/seoul/zones";
import { useI18n } from "@/i18n/client";

export default function BadgeView({ badge }: { badge: Badge }) {
  const { t, lang } = useI18n();
  const all = badge.zones.length === ZONES.length;
  return (
    <div className="grid gap-6">
      <section className="panel relative overflow-hidden text-center" data-badge>
        <p className="text-[11px] font-semibold tracking-[0.25em] text-glow">{t.seoul.kicker}</p>
        <div className="mx-auto mt-4 flex h-24 w-24 items-center justify-center rounded-full border-4 border-glow bg-berry/80 shadow-[0_0_40px_rgba(255,207,112,0.35)]">
          {badge.country ? <Ornament type="flag" country={badge.country} size={64} /> : <span className="text-4xl">★</span>}
        </div>
        <h1 className="mt-4 font-serif text-2xl font-bold">{t.seoul.badge.title(badge.name)}</h1>
        {badge.country && <p className="mt-1 text-sm text-cream/65">{countryName(badge.country, lang)}</p>}
        <p className="mt-2 text-sm font-semibold text-glow-soft">{all ? t.seoul.badge.allDone : t.seoul.badge.zones(badge.zones.length, ZONES.length)}</p>
        <ul className="mt-4 grid grid-cols-3 gap-2">
          {ZONES.map((z) => {
            const ok = badge.zones.includes(z.id);
            return (
              <li key={z.id} className="flex flex-col items-center gap-1">
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-full text-lg"
                  style={{ background: ok ? z.color : "transparent", border: ok ? "2px solid #ffcf70" : "2px dashed rgba(255,255,255,0.25)" }}
                  aria-hidden
                >
                  {ok ? "★" : ""}
                </span>
                <span className={`text-[11px] ${ok ? "text-cream" : "text-cream/40"}`}>{z[lang]}</span>
              </li>
            );
          })}
        </ul>
      </section>
      <PosterButton
        filename="seoul-badge.png"
        make={() => ({
          kicker: t.seoul.kicker,
          title: t.seoul.badge.title(badge.name),
          lines: [all ? t.seoul.badge.allDone : t.seoul.badge.zones(badge.zones.length, ZONES.length)],
          art: { kind: "stamps", zones: ZONES.map((z) => ({ label: z[lang], done: badge.zones.includes(z.id), color: z.color })) },
          cta: t.seoul.badge.tryIt,
          brand: t.site.name,
        })}
      />
      <Link href="/seoul/quest" className="btn-red h-13">
        {t.seoul.badge.tryIt}
      </Link>
    </div>
  );
}
