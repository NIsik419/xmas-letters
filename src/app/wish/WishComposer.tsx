"use client";

import { useState } from "react";
import CharCount from "@/components/CharCount";
import ShareActions from "@/components/ShareActions";
import WishCard from "@/components/WishCard";
import { cleanText, textLength } from "@/lib/codec";
import { wishShareText } from "@/lib/shareText";
import { encodeWish, WISH_LIMITS, WISH_STYLES, type Wish } from "@/lib/wish";

export default function WishComposer() {
  const [name, setName] = useState("");
  const [wish, setWish] = useState("");
  const [style, setStyle] = useState<0 | 1 | 2>(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Wish | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !wish.trim()) return setError("이름과 소원을 모두 적어 주세요");
    if (textLength(name) > WISH_LIMITS.name || textLength(wish) > WISH_LIMITS.wish) return setError("글자 수를 줄여 주세요");
    setResult({ name: cleanText(name, WISH_LIMITS.name), wish: cleanText(wish, WISH_LIMITS.wish, true), style });
  }

  const preview: Wish = { name: name.trim() || "나", wish: wish.trim() || "내년에도 다 같이 건강하게", style };

  if (result) {
    return (
      <div className="fade-up grid gap-5">
        <WishCard wish={result} />
        <ShareActions path={`/wish/${encodeWish(result)}`} text={wishShareText(result)} title="크리스마스 소원 카드" />
        <button type="button" onClick={() => setResult(null)} className="btn-secondary">다시 쓰기</button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <WishCard wish={preview} />
      <fieldset>
        <legend className="field-label">분위기</legend>
        <div className="grid grid-cols-3 gap-2">
          {WISH_STYLES.map((s) => (
            <label key={s.id} className={`cursor-pointer rounded-xl border-2 py-2 text-center text-sm ${style === s.id ? "border-glow bg-glow/10" : "border-transparent bg-white/5"}`}>
              <input type="radio" name="style" className="sr-only" checked={style === s.id} onChange={() => setStyle(s.id)} />
              {s.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <div className="flex items-end justify-between">
          <label htmlFor="wname" className="field-label">이름</label>
          <CharCount value={name} max={WISH_LIMITS.name} />
        </div>
        <input id="wname" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 하늘" autoComplete="off" />
      </div>
      <div>
        <div className="flex items-end justify-between">
          <label htmlFor="wish" className="field-label">올해 크리스마스 소원</label>
          <CharCount value={wish} max={WISH_LIMITS.wish} />
        </div>
        <textarea id="wish" className="field min-h-24 font-serif" value={wish} onChange={(e) => setWish(e.target.value)} placeholder="내년에도 다 같이 건강하게" />
      </div>
      <p className="min-h-4 text-sm text-berry" aria-live="polite">{error}</p>
      <button type="submit" className="btn-primary h-14 text-lg">소원 카드 만들기</button>
    </form>
  );
}
