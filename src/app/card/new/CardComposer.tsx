"use client";

import { useState } from "react";
import CardArt from "@/components/CardArt";
import CharCount from "@/components/CharCount";
import ShareActions from "@/components/ShareActions";
import { CARD_DESIGNS, CARD_LIMITS, cardPath, type Card, type CardDesign } from "@/lib/card";
import { cleanText, textLength } from "@/lib/codec";
import { cardShareText } from "@/lib/shareText";

const SAMPLE = "올 한 해 정말 고마웠어요.\n따뜻하고 행복한 크리스마스 보내요!";

export default function CardComposer({ initialTo = "", initialFrom = "" }: { initialTo?: string; initialFrom?: string }) {
  const [design, setDesign] = useState<CardDesign>("snowy");
  const [to, setTo] = useState(initialTo);
  const [from, setFrom] = useState(initialFrom);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<Card | null>(null);
  const [touched, setTouched] = useState(false);

  const errors = {
    to: !to.trim() ? "받는 사람을 적어 주세요" : textLength(to) > CARD_LIMITS.to ? `${CARD_LIMITS.to}자까지 쓸 수 있어요` : "",
    from: !from.trim() ? "보내는 사람을 적어 주세요" : textLength(from) > CARD_LIMITS.from ? `${CARD_LIMITS.from}자까지 쓸 수 있어요` : "",
    message: !message.trim()
      ? "메시지를 적어 주세요"
      : textLength(message) > CARD_LIMITS.message
        ? `${CARD_LIMITS.message}자까지 쓸 수 있어요`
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
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (result) {
    return (
      <div className="fade-up grid gap-5">
        <div className="panel text-center">
          <p className="text-sm text-glow-soft">카드가 완성됐어요</p>
          <h1 className="mt-1 text-xl font-bold">{result.to}님에게 보낼 링크</h1>
          <div className="mx-auto mt-4 w-48 overflow-hidden rounded-xl shadow-2xl">
            <CardArt design={result.design} className="aspect-[10/7]" />
          </div>
        </div>
        <ShareActions path={cardPath(result)} text={cardShareText(result)} title="크리스마스 카드가 도착했어요" />
        <button type="button" onClick={() => setResult(null)} className="btn-secondary">
          내용 고치기
        </button>
      </div>
    );
  }

  const show = (k: keyof typeof errors) => (touched ? errors[k] : "");

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6">
      <fieldset>
        <legend className="field-label">카드 디자인</legend>
        <div className="grid grid-cols-3 gap-2" role="radiogroup">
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
              <span className="mt-1.5 block text-center text-xs font-medium">{d.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="to" className="field-label">
            받는 사람
          </label>
          <input
            id="to"
            className="field"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder="예: 지민"
            autoComplete="off"
            maxLength={CARD_LIMITS.to + 5}
            aria-invalid={!!show("to")}
            aria-describedby="to-err"
          />
          <p id="to-err" className="mt-1 min-h-4 text-xs text-berry">{show("to")}</p>
        </div>
        <div>
          <label htmlFor="from" className="field-label">
            보내는 사람
          </label>
          <input
            id="from"
            className="field"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            placeholder="예: 서준"
            autoComplete="off"
            maxLength={CARD_LIMITS.from + 5}
            aria-invalid={!!show("from")}
            aria-describedby="from-err"
          />
          <p id="from-err" className="mt-1 min-h-4 text-xs text-berry">{show("from")}</p>
        </div>
      </div>

      <div>
        <div className="flex items-end justify-between">
          <label htmlFor="message" className="field-label">
            메시지
          </label>
          <CharCount value={message} max={CARD_LIMITS.message} />
        </div>
        <textarea
          id="message"
          className="field min-h-40 resize-y font-serif leading-relaxed"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={SAMPLE}
          aria-invalid={!!show("message")}
          aria-describedby="message-err message-hint"
        />
        <p id="message-err" className="mt-1 min-h-4 text-xs text-berry">{show("message")}</p>
        <p id="message-hint" className="text-xs text-cream/50">
          내용은 링크 안에만 담겨요. 링크를 가진 사람은 누구나 볼 수 있으니 민감한 정보는 적지 마세요.
        </p>
      </div>

      <button type="submit" className="btn-primary h-14 text-lg">
        링크 만들기
      </button>
    </form>
  );
}
