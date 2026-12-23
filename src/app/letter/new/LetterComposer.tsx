"use client";

import { useEffect, useState } from "react";
import CharCount from "@/components/CharCount";
import ShareActions from "@/components/ShareActions";
import { cleanText, textLength } from "@/lib/codec";
import { encodeLetter, LETTER_LIMITS, letterYearFor, type Letter } from "@/lib/letter";
import { letterShareText } from "@/lib/shareText";

export default function LetterComposer() {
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
    to: !to.trim() ? "받는 사람을 적어 주세요" : textLength(to) > LETTER_LIMITS.to ? "너무 길어요" : "",
    from: !from.trim() ? "보내는 사람을 적어 주세요" : textLength(from) > LETTER_LIMITS.from ? "너무 길어요" : "",
    message: !message.trim() ? "편지 내용을 적어 주세요" : textLength(message) > LETTER_LIMITS.message ? `${LETTER_LIMITS.message}자까지 쓸 수 있어요` : "",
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
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (result) {
    return (
      <div className="fade-up grid gap-5">
        <div className="panel text-center">
          <p className="text-sm text-glow-soft">편지를 봉인했어요</p>
          <h2 className="mt-1 text-xl font-bold">{result.year}년 12월 25일 0시에 열려요</h2>
          <p className="mt-2 text-sm text-cream/65">그전까지 {result.to}님은 봉투와 남은 시간만 볼 수 있어요.</p>
        </div>
        <ShareActions path={`/letter/${encodeLetter(result)}`} text={letterShareText(result)} title="봉인 편지가 도착했어요" />
        <button type="button" onClick={() => setResult(null)} className="btn-secondary">
          내용 고치기
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="to" className="field-label">받는 사람</label>
          <input id="to" className="field" value={to} onChange={(e) => setTo(e.target.value)} placeholder="예: 엄마" autoComplete="off" aria-describedby="to-err" />
          <p id="to-err" className="mt-1 min-h-4 text-xs text-berry">{show("to")}</p>
        </div>
        <div>
          <label htmlFor="from" className="field-label">보내는 사람</label>
          <input id="from" className="field" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="예: 막내" autoComplete="off" aria-describedby="from-err" />
          <p id="from-err" className="mt-1 min-h-4 text-xs text-berry">{show("from")}</p>
        </div>
      </div>
      <div>
        <div className="flex items-end justify-between">
          <label htmlFor="message" className="field-label">크리스마스 아침에 읽을 편지</label>
          <CharCount value={message} max={LETTER_LIMITS.message} />
        </div>
        <textarea id="message" className="field min-h-48 font-serif leading-relaxed" value={message} onChange={(e) => setMessage(e.target.value)} aria-describedby="message-err seal-note" />
        <p id="message-err" className="mt-1 min-h-4 text-xs text-berry">{show("message")}</p>
        <p id="seal-note" className="text-xs leading-relaxed text-cream/50">
          봉인은 분위기를 위한 연출이에요. 내용은 링크 안에 들어 있어서, 마음먹으면 크리스마스 전에도 꺼내 볼 수 있어요. 비밀번호 같은 정보는 적지 마세요.
        </p>
      </div>
      <button type="submit" className="btn-primary h-14 text-lg">봉인하고 링크 만들기</button>
    </form>
  );
}
