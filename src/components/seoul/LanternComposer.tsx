"use client";

import Link from "next/link";
import { useState } from "react";
import CharCount from "../CharCount";
import PosterButton from "./PosterButton";
import ShareActions from "../ShareActions";
import WishCard from "../WishCard";
import { cleanText, textLength } from "@/lib/codec";
import { encodeWish, NEW_YEAR_STYLE, WISH_LIMITS, type Wish } from "@/lib/wish";
import { addWish } from "@/lib/wishLog";
import { useI18n } from "@/i18n/client";

export default function LanternComposer() {
  const { t, lang } = useI18n();
  const [name, setName] = useState("");
  const [wish, setWish] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Wish | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !wish.trim()) return setError(t.wish.needBoth);
    if (textLength(name) > WISH_LIMITS.name || textLength(wish) > WISH_LIMITS.wish) return setError(t.common.reduceText);
    setResult({ name: cleanText(name, WISH_LIMITS.name), wish: cleanText(wish, WISH_LIMITS.wish, true), style: NEW_YEAR_STYLE, lang });
    addWish();
  }

  if (result) {
    return (
      <div className="fade-up grid gap-5" data-lantern-done>
        <WishCard wish={result} />
        <ShareActions path={`/wish/${encodeWish(result)}`} text={t.seoul.lantern.share(result.name)} title={t.seoul.lantern.cardTitle(result.name)} />
        <PosterButton
          filename="new-year-lantern.png"
          make={() => ({
            kicker: t.seoul.lantern.festival.toUpperCase(),
            title: t.seoul.lantern.cardTitle(result.name),
            lines: [`“${result.wish}”`],
            art: { kind: "lantern" },
            cta: t.seoul.lantern.title,
            brand: t.site.name,
          })}
        />
        <Link href="/world?newyear=1" className="btn-red h-13">
          {t.seoul.lantern.worldCta}
        </Link>
      </div>
    );
  }

  const preview: Wish = { name: name.trim() || t.wish.defaultName, wish: wish.trim() || t.seoul.lantern.bodyPh, style: NEW_YEAR_STYLE, lang };
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <WishCard wish={preview} />
      <div>
        <div className="flex items-end justify-between">
          <label htmlFor="ln-name" className="field-label">{t.wish.name}</label>
          <CharCount value={name} max={WISH_LIMITS.name} />
        </div>
        <input id="ln-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" />
      </div>
      <div>
        <div className="flex items-end justify-between">
          <label htmlFor="ln-wish" className="field-label">{t.seoul.lantern.body}</label>
          <CharCount value={wish} max={WISH_LIMITS.wish} />
        </div>
        <textarea id="ln-wish" className="field min-h-24" value={wish} onChange={(e) => setWish(e.target.value)} placeholder={t.seoul.lantern.bodyPh} />
      </div>
      <p className="min-h-4 text-sm text-berry" aria-live="polite">{error}</p>
      <button type="submit" className="btn-red h-14 text-lg">{t.seoul.lantern.make}</button>
    </form>
  );
}
