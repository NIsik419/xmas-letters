"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import CharCount from "../CharCount";
import CountrySelect from "./CountrySelect";
import ShareActions from "../ShareActions";
import { cleanText } from "@/lib/codec";
import { BADGE_LIMITS, badgePath, type Badge } from "@/lib/seoul/badge";
import { getMyCountry, isCountry, setMyCountry } from "@/lib/seoul/countries";
import { readWorldStamps, ZONES } from "@/lib/seoul/zones";
import { useI18n } from "@/i18n/client";

/** 서울 스탬프 퀘스트: 3D 마을에서 찍은 스탬프를 보여 주고 배지 링크를 만듦 */
export default function Quest() {
  const { t, lang } = useI18n();
  const [done, setDone] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [badge, setBadge] = useState<Badge | null>(null);
  useEffect(() => {
    // 진행 상황과 내 나라는 이 기기 저장소에만 있어요.
    /* eslint-disable react-hooks/set-state-in-effect */
    setDone(readWorldStamps());
    setCountry(getMyCountry() ?? "");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  function make(e: React.FormEvent) {
    e.preventDefault();
    const n = cleanText(name, BADGE_LIMITS.name);
    if (!n || done.length === 0) return;
    if (isCountry(country)) setMyCountry(country);
    setBadge({ name: n, zones: done, lang, country: isCountry(country) ? country : undefined });
  }

  return (
    <div className="grid gap-6">
      <div>
        <p className="mb-2 text-sm font-semibold text-glow-soft" data-quest-progress>
          {t.seoul.quest.progress(done.length, ZONES.length)}
        </p>
        <ul className="grid grid-cols-2 gap-3">
          {ZONES.map((z) => {
            const ok = done.includes(z.id);
            return (
              <li key={z.id} className={`rounded-2xl p-3 ${ok ? "bg-white/10" : "border border-dashed border-white/20"}`} data-zone={z.id} data-done={ok}>
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold" style={{ background: ok ? z.color : "transparent", border: ok ? "none" : "2px dashed rgba(255,255,255,0.3)" }} aria-hidden>
                    {ok ? "★" : ""}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{z[lang]}</span>
                    <span className="block text-[11px] text-cream/55">{ok ? t.seoul.quest.stamped : t.seoul.quest.notYet}</span>
                  </span>
                </div>
                <p className="mt-2 text-[11px] leading-snug text-cream/55">{lang === "en" ? z.hintEn : z.hintKo}</p>
              </li>
            );
          })}
        </ul>
      </div>

      <Link href="/world" className="btn-primary h-13">
        {t.seoul.quest.walk}
      </Link>

      {badge ? (
        <div className="grid gap-3">
          <ShareActions path={badgePath(badge)} text={t.seoul.badge.share(badge.name, badge.zones.length)} title={t.seoul.badge.title(badge.name)} />
          <button type="button" className="btn-secondary" onClick={() => setBadge(null)}>
            {t.common.editAgain}
          </button>
        </div>
      ) : (
        <form onSubmit={make} className="panel grid gap-3">
          <h2 className="text-base font-bold text-glow-soft">{t.seoul.quest.makeBadge}</h2>
          <div>
            <div className="flex items-end justify-between">
              <label htmlFor="badge-name" className="field-label">{t.seoul.badge.nameLabel}</label>
              <CharCount value={name} max={BADGE_LIMITS.name} />
            </div>
            <input id="badge-name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder={t.seoul.badge.namePh} autoComplete="nickname" />
          </div>
          <CountrySelect id="badge-country" value={country} onChange={setCountry} label={t.seoul.countryOptional} />
          {done.length === 0 && <p className="text-xs text-cream/55">{t.seoul.quest.needOne}</p>}
          <button type="submit" disabled={done.length === 0 || !name.trim()} className="btn-red h-12 disabled:opacity-50">
            {t.seoul.badge.create}
          </button>
        </form>
      )}
    </div>
  );
}
