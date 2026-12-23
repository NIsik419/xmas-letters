"use client";

import { useState } from "react";
import CharCount from "@/components/CharCount";
import ShareActions from "@/components/ShareActions";
import WishCard from "@/components/WishCard";
import { cleanText, textLength } from "@/lib/codec";
import { wishShareText } from "@/lib/shareText";
import { addWish } from "@/lib/wishLog";
import { encodeWish, WISH_LIMITS, WISH_STYLES, type Wish } from "@/lib/wish";
import { useI18n } from "@/i18n/client";

export default function WishComposer() {
  const { t, lang } = useI18n();
  const [name, setName] = useState("");
  const [wish, setWish] = useState("");
  const [style, setStyle] = useState<0 | 1 | 2 | 3>(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Wish | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !wish.trim()) return setError(t.wish.needBoth);
    if (textLength(name) > WISH_LIMITS.name || textLength(wish) > WISH_LIMITS.wish) return setError(t.common.reduceText);
    setResult({ name: cleanText(name, WISH_LIMITS.name), wish: cleanText(wish, WISH_LIMITS.wish, true), style, lang });
    addWish();
  }

  const preview: Wish = { name: name.trim() || t.wish.defaultName, wish: wish.trim() || t.wish.samplePh, style, lang };

  if (result) {
    return (
      <div className="fade-up grid gap-5">
        <WishCard wish={result} />
        <ShareActions path={`/wish/${encodeWish(result)}`} text={wishShareText(result, lang)} title={t.wish.shareTitle} />
        <button type="button" onClick={() => setResult(null)} className="btn-secondary">{t.wish.again}</button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <WishCard wish={preview} />
      <fieldset>
        <legend className="field-label">{t.wish.mood}</legend>
        <div className="grid grid-cols-3 gap-2">
          {WISH_STYLES.map((s) => (
            <label key={s.id} className={`cursor-pointer rounded-xl border-2 py-2 text-center text-sm ${style === s.id ? "border-glow bg-glow/10" : "border-transparent bg-white/5"}`}>
              <input type="radio" name="style" className="sr-only" checked={style === s.id} onChange={() => setStyle(s.id)} />
              {t.wish.styles[s.id]}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <div className="flex items-end justify-between">
          <label htmlFor="wname" className="field-label">{t.wish.name}</label>
          <CharCount value={name} max={WISH_LIMITS.name} />
        </div>
        <input id="wname" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder={t.tree.namePh} autoComplete="off" />
      </div>
      <div>
        <div className="flex items-end justify-between">
          <label htmlFor="wish" className="field-label">{t.wish.wish}</label>
          <CharCount value={wish} max={WISH_LIMITS.wish} />
        </div>
        <textarea id="wish" className="field min-h-24 font-serif" value={wish} onChange={(e) => setWish(e.target.value)} placeholder={t.wish.samplePh} />
      </div>
      <p className="min-h-4 text-sm text-berry" aria-live="polite">{error}</p>
      <button type="submit" className="btn-primary h-14 text-lg">{t.wish.create}</button>
    </form>
  );
}
