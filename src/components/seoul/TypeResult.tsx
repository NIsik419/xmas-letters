"use client";

import Link from "next/link";
import PosterButton from "./PosterButton";
import ShareActions from "../ShareActions";
import { TYPES, type TypeId } from "@/lib/seoul/typeTest";
import { useI18n } from "@/i18n/client";

export default function TypeResult({ id }: { id: TypeId }) {
  const { t, lang } = useI18n();
  const ty = TYPES[id];
  return (
    <div className="grid gap-6">
      <section className="panel text-center" data-type-result={id}>
        <p className="text-[11px] font-semibold tracking-[0.25em] text-glow">{t.seoul.type.result}</p>
        <div className="mx-auto mt-4 flex h-28 w-28 items-center justify-center rounded-full text-6xl" style={{ background: `radial-gradient(circle, ${ty.colors[0]}, ${ty.colors[1]})` }} aria-hidden>
          {ty.emoji}
        </div>
        <h1 className="mt-4 font-serif text-2xl font-bold">{ty.name[lang]}</h1>
        <p className="mt-3 text-sm leading-relaxed text-cream/75">{ty.desc[lang]}</p>
        <h2 className="mt-5 text-sm font-semibold text-glow-soft">{t.seoul.type.spots}</h2>
        <ul className="mt-2 flex flex-wrap justify-center gap-2">
          {ty.spots.map((s) => (
            <li key={s.en} className="rounded-full bg-white/10 px-3 py-1 text-sm">
              {s[lang]}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[11px] text-cream/45">{t.seoul.type.placeholderNote}</p>
      </section>
      <ShareActions path={`/seoul/type/${id}?l=${lang}`} text={t.seoul.type.share(ty.name[lang])} title={t.seoul.type.title} showOpen={false} />
      <PosterButton
        filename={`seoul-type-${id}.png`}
        make={() => ({
          kicker: t.seoul.kicker,
          title: ty.name[lang],
          lines: [ty.spots.map((s) => s[lang]).join(" · ")],
          art: { kind: "type", emoji: ty.emoji, colors: ty.colors },
          cta: t.seoul.type.title,
          brand: t.site.name,
        })}
      />
      <div className="grid grid-cols-2 gap-3">
        <Link href="/seoul/type" className="btn-secondary">{t.seoul.type.retake}</Link>
        <Link href="/seoul" className="btn-secondary">{t.seoul.heading}</Link>
      </div>
    </div>
  );
}
