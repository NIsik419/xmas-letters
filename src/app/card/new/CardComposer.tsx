"use client";

import { useState } from "react";
import CardArt from "@/components/CardArt";
import CharCount from "@/components/CharCount";
import ShareActions from "@/components/ShareActions";
import { CARD_DESIGNS, CARD_LIMITS, cardPath, type Card, type CardDesign } from "@/lib/card";
import { cleanText, textLength } from "@/lib/codec";
import { cardShareText } from "@/lib/shareText";
import { CARD_TEMPLATES, templatesFor } from "@/lib/seoul/templates";
import { useI18n } from "@/i18n/client";


export default function CardComposer({ initialTo = "", initialFrom = "", seoul = false }: { initialTo?: string; initialFrom?: string; seoul?: boolean }) {
  const { t, lang } = useI18n();
  const [design, setDesign] = useState<CardDesign>(seoul ? "namsan" : "snowy");
  // 템플릿 언어는 영어가 기본
  const [tplLang, setTplLang] = useState("en");
  const [to, setTo] = useState(initialTo);
  const [from, setFrom] = useState(initialFrom);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<Card | null>(null);
  const [touched, setTouched] = useState(false);

  const errors = {
    to: !to.trim() ? t.card.needTo : textLength(to) > CARD_LIMITS.to ? t.common.tooLong(CARD_LIMITS.to) : "",
    from: !from.trim() ? t.card.needFrom : textLength(from) > CARD_LIMITS.from ? t.common.tooLong(CARD_LIMITS.from) : "",
    message: !message.trim()
      ? t.card.needMessage
      : textLength(message) > CARD_LIMITS.message
        ? t.common.tooLong(CARD_LIMITS.message)
        : "",
  };
  const valid = !errors.to && !errors.from && !errors.message;

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    setResult({
      design,
      to: cleanText(to, CARD_LIMITS.to),
      from: cleanText(from, CARD_LIMITS.from),
      message: cleanText(message, CARD_LIMITS.message, true),
      lang,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (result) {
    return (
      <div className="fade-up grid gap-5">
        <div className="panel text-center">
          <p className="text-sm text-glow-soft">{t.card.done}</p>
          <h2 className="mt-1 text-xl font-bold">{t.card.linkFor(result.to)}</h2>
          <div className="mx-auto mt-4 w-48 overflow-hidden rounded-xl shadow-2xl">
            <CardArt design={result.design} className="aspect-[10/7]" />
          </div>
        </div>
        <ShareActions path={cardPath(result)} text={cardShareText(result, lang)} title={t.card.shareTitle} />
        <button type="button" onClick={() => setResult(null)} className="btn-secondary">
          {t.common.editAgain}
        </button>
      </div>
    );
  }

  const show = (k: keyof typeof errors) => (touched ? errors[k] : "");

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6">
      <fieldset>
        <legend className="field-label">{t.card.design}</legend>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" data-designs>
          {CARD_DESIGNS.map((d) => (
            <label
              key={d.id}
              className={`cursor-pointer rounded-2xl border-2 p-1.5 transition ${
                design === d.id ? "border-glow bg-glow/10" : "border-transparent bg-white/5"
              }`}
            >
              <input
                type="radio"
                name="design"
                value={d.id}
                checked={design === d.id}
                onChange={() => setDesign(d.id)}
                className="sr-only"
              />
              <CardArt design={d.id} className="aspect-[10/7] rounded-xl" />
              <span className="mt-1.5 block text-center text-xs font-medium">{t.card.designs[d.id]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="to" className="field-label">
            {t.card.to}
          </label>
          <input
            id="to"
            className="field"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder={t.card.toPh}
            autoComplete="off"
            maxLength={CARD_LIMITS.to + 5}
            aria-invalid={!!show("to")}
            aria-describedby="to-err"
          />
          <p id="to-err" className="mt-1 min-h-4 text-xs text-berry">{show("to")}</p>
        </div>
        <div>
          <label htmlFor="from" className="field-label">
            {t.card.from}
          </label>
          <input
            id="from"
            className="field"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            placeholder={t.card.fromPh}
            autoComplete="off"
            maxLength={CARD_LIMITS.from + 5}
            aria-invalid={!!show("from")}
            aria-describedby="from-err"
          />
          <p id="from-err" className="mt-1 min-h-4 text-xs text-berry">{show("from")}</p>
        </div>
      </div>

      <details open={seoul} className="rounded-2xl bg-white/5 p-3" data-templates>
        <summary className="cursor-pointer text-sm font-semibold text-glow-soft">{t.seoul.templates}</summary>
        <div className="mt-3 grid gap-2">
          <label htmlFor="tpl-lang" className="text-xs text-cream/60">
            {t.seoul.templateLang}
          </label>
          <select id="tpl-lang" className="field" value={tplLang} onChange={(e) => setTplLang(e.target.value)}>
            {CARD_TEMPLATES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
          {templatesFor(tplLang).lines.map((line) => (
            <button
              key={line}
              type="button"
              onClick={() => setMessage(line)}
              className="rounded-xl bg-white/5 px-3 py-2 text-left text-sm leading-snug text-cream/85 hover:bg-white/10"
              aria-label={`${t.seoul.useTemplate}: ${line}`}
            >
              {line}
            </button>
          ))}
        </div>
      </details>

      <div>
        <div className="flex items-end justify-between">
          <label htmlFor="message" className="field-label">
            {t.card.message}
          </label>
          <CharCount value={message} max={CARD_LIMITS.message} />
        </div>
        <textarea
          id="message"
          className="field min-h-40 resize-y font-serif leading-relaxed"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t.card.sample}
          aria-invalid={!!show("message")}
          aria-describedby="message-err message-hint"
        />
        <p id="message-err" className="mt-1 min-h-4 text-xs text-berry">{show("message")}</p>
        <p id="message-hint" className="text-xs text-cream/50">
          {t.common.privacyNote}
        </p>
      </div>

      <button type="submit" className="btn-primary h-14 text-lg">
        {t.card.create}
      </button>
    </form>
  );
}
