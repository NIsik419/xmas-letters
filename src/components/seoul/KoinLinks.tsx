"use client";

import { KOIN_LINKS } from "@/config/koin";
import { useI18n } from "@/i18n/client";

/** KOIN 연결 자리(링크가 정해지기 전에는 "준비 중") */
export default function KoinLinks() {
  const { t, lang } = useI18n();
  return (
    <section aria-label={t.seoul.koin.title} className="rounded-3xl border border-white/10 p-4" data-koin>
      <h2 className="text-base font-bold text-glow-soft">{t.seoul.koin.title}</h2>
      <p className="mt-1 text-xs text-cream/55">{t.seoul.koin.note}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {KOIN_LINKS.map((l) =>
          l.url ? (
            <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer" className="btn-secondary min-h-11 text-xs">
              {l[lang]}
            </a>
          ) : (
            <span key={l.id} className="flex min-h-11 flex-col items-center justify-center rounded-2xl bg-white/5 px-2 text-center text-xs text-cream/55">
              {l[lang]}
              <span className="text-[10px] text-cream/40">{t.seoul.koin.soon}</span>
            </span>
          ),
        )}
      </div>
    </section>
  );
}
