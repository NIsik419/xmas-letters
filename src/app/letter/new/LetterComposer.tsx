"use client";

import { useEffect, useState } from "react";
import CharCount from "@/components/CharCount";
import ShareActions from "@/components/ShareActions";
import { cleanText, textLength } from "@/lib/codec";
import { encodeLetter, LETTER_LIMITS, letterYearFor, type Letter } from "@/lib/letter";
import { letterShareText } from "@/lib/shareText";
import { useI18n } from "@/i18n/client";

export default function LetterComposer() {
  const { t, lang } = useI18n();
  const [to, setTo] = useState("");
  const [from, setFrom] = useState("");
  const [message, setMessage] = useState("");
  const [year, setYear] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const [result, setResult] = useState<Letter | null>(null);

  useEffect(() => {
    // 현재 시각 기준 연도는 브라우저에서 계산합니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setYear(letterYearFor(Date.now()));
  }, []);

  const errors = {
    to: !to.trim() ? t.card.needTo : textLength(to) > LETTER_LIMITS.to ? t.letter.tooLongShort : "",
    from: !from.trim() ? t.card.needFrom : textLength(from) > LETTER_LIMITS.from ? t.letter.tooLongShort : "",
    message: !message.trim() ? t.letter.needBody : textLength(message) > LETTER_LIMITS.message ? t.common.tooLong(LETTER_LIMITS.message) : "",
  };
  const show = (k: keyof typeof errors) => (touched ? errors[k] : "");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (errors.to || errors.from || errors.message || !year) return;
    setResult({
      to: cleanText(to, LETTER_LIMITS.to),
      from: cleanText(from, LETTER_LIMITS.from),
      message: cleanText(message, LETTER_LIMITS.message, true),
      year,
      lang,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (result) {
    return (
      <div className="fade-up grid gap-5">
        <div className="panel text-center">
          <p className="text-sm text-glow-soft">{t.letter.sealed}</p>
          <h2 className="mt-1 text-xl font-bold">{t.letter.opensAt(result.year)}</h2>
          <p className="mt-2 text-sm text-cream/65">{t.letter.beforeThat(result.to)}</p>
        </div>
        <ShareActions path={`/letter/${encodeLetter(result)}`} text={letterShareText(result, lang)} title={t.letter.shareTitle} />
        <button type="button" onClick={() => setResult(null)} className="btn-secondary">
          {t.common.editAgain}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="to" className="field-label">{t.card.to}</label>
          <input id="to" className="field" value={to} onChange={(e) => setTo(e.target.value)} placeholder={t.letter.toPh} autoComplete="off" aria-describedby="to-err" />
          <p id="to-err" className="mt-1 min-h-4 text-xs text-berry">{show("to")}</p>
        </div>
        <div>
          <label htmlFor="from" className="field-label">{t.card.from}</label>
          <input id="from" className="field" value={from} onChange={(e) => setFrom(e.target.value)} placeholder={t.letter.fromPh} autoComplete="off" aria-describedby="from-err" />
          <p id="from-err" className="mt-1 min-h-4 text-xs text-berry">{show("from")}</p>
        </div>
      </div>
      <div>
        <div className="flex items-end justify-between">
          <label htmlFor="message" className="field-label">{t.letter.body}</label>
          <CharCount value={message} max={LETTER_LIMITS.message} />
        </div>
        <textarea id="message" className="field min-h-48 font-serif leading-relaxed" value={message} onChange={(e) => setMessage(e.target.value)} aria-describedby="message-err seal-note" />
        <p id="message-err" className="mt-1 min-h-4 text-xs text-berry">{show("message")}</p>
        <p id="seal-note" className="text-xs leading-relaxed text-cream/50">
          {t.letter.sealNote}
        </p>
      </div>
      <button type="submit" className="btn-primary h-14 text-lg">{t.letter.create}</button>
    </form>
  );
}
