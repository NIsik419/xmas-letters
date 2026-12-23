"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Countdown from "@/components/Countdown";
import { christmasKst, decodeLetter, isUnlocked, type Letter } from "@/lib/letter";

type Props = {
  /** 본문을 뺀 겉봉 정보 */
  envelope: Omit<Letter, "message">;
  /** 링크의 인코딩 문자열. 본문은 열릴 때 브라우저에서 풀어요(잠긴 화면 HTML에 본문이 그대로 실리지 않게). */
  encoded: string;
  forced: "open" | "locked" | null;
};

export default function LetterView({ envelope: letter, encoded, forced }: Props) {
  const [state, setState] = useState<"loading" | "locked" | "open">("loading");
  const [unsealing, setUnsealing] = useState(false);
  const target = christmasKst(letter.year);

  useEffect(() => {
    // 잠금 여부는 보는 사람의 현재 시각으로 판단합니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(forced ?? (isUnlocked(letter, Date.now()) ? "open" : "locked"));
  }, [letter, forced]);

  const onDone = useCallback(() => {
    if (forced) return;
    setUnsealing(true);
    window.setTimeout(() => setState("open"), 900);
  }, [forced]);

  const decoded = state === "open" ? decodeLetter(encoded) : null;
  const message = decoded && decoded.ok ? decoded.value.message : "";

  if (state === "loading") {
    return <div className="mx-auto mt-16 h-56 w-full max-w-xs animate-pulse rounded-2xl bg-white/5" aria-label="불러오는 중" />;
  }

  return (
    <div className="flex flex-1 flex-col">
      {forced && (
        <p className="mb-4 rounded-xl border border-glow/40 bg-glow/10 px-3 py-2 text-center text-xs text-glow-soft">
          개발 모드 미리보기: {forced === "open" ? "열린 상태" : "잠긴 상태"}
        </p>
      )}
      {state === "locked" ? (
        <section className="flex flex-1 flex-col items-center text-center">
          <p className="text-sm text-cream/70">
            <span className="font-semibold text-glow-soft">{letter.from}</span>님이 보낸 봉인 편지
          </p>
          <div className={`relative mt-8 aspect-[3/2] w-[min(320px,84vw)] transition duration-700 ${unsealing ? "scale-110 opacity-0" : "float-y"}`}>
            <div className="absolute inset-0 rounded-lg bg-[#e9dcc0] shadow-2xl" />
            <div className="absolute inset-x-0 top-0 h-[60%] rounded-t-lg bg-[#dcc79f]" style={{ clipPath: "polygon(0 0,100% 0,50% 100%)" }} />
            <div className="absolute left-1/2 top-[54%] flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full shadow-lg" style={{ background: "radial-gradient(circle at 35% 35%, #ef6b5f, #a82828 75%)" }}>
              <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden>
                <rect x="6" y="10" width="12" height="10" rx="2" fill="#ffd9d3" />
                <path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" stroke="#ffd9d3" strokeWidth="2" fill="none" />
              </svg>
            </div>
            <div className="absolute inset-x-0 bottom-[10%] text-center font-serif text-lg font-bold text-[#6b4a2b]">To. {letter.to}</div>
          </div>
          <h1 className="mt-10 text-xl font-bold">크리스마스 아침에 열려요</h1>
          <p className="mt-1 text-sm text-cream/60">{letter.year}년 12월 25일 0시 (한국 시간)</p>
          <div className="mt-5">
            <Countdown target={target} onDone={onDone} />
          </div>
          <p className="mt-8 max-w-xs text-xs leading-relaxed text-cream/45">
            이 봉인은 분위기를 위한 연출이에요. 그때까지 링크를 잘 간직해 주세요.
          </p>
        </section>
      ) : (
        <article className="fade-up rounded-2xl bg-[#fbf5e8] p-6 text-[#3d2c1f] shadow-2xl" aria-label={`${letter.from}님의 편지`}>
          <div className="mb-4 flex items-center justify-between text-xs text-[#9b6b45]">
            <span>{letter.year}. 12. 25</span>
            <span className="rounded-full border border-[#c0533f] px-2 py-0.5 text-[#c0533f]">봉인 해제</span>
          </div>
          <div className="font-serif text-lg font-bold text-[#a8432f]">To. {letter.to}</div>
          <p className="mt-5 whitespace-pre-wrap font-serif text-[17px] leading-8">{message}</p>
          <div className="mt-8 text-right font-serif text-lg font-bold text-[#a8432f]">From. {letter.from}</div>
        </article>
      )}
      <div className="mt-8 grid gap-3">
        <Link href="/letter/new" className="btn-secondary">나도 봉인 편지 쓰기</Link>
        <Link href="/" className="text-center text-sm text-cream/55 underline underline-offset-4">눈꽃우체국 둘러보기</Link>
      </div>
    </div>
  );
}
