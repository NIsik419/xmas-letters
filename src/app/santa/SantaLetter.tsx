"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import CharCount from "@/components/CharCount";
import { cleanText, textLength } from "@/lib/codec";

const KEY = "noonkkot:santa-letters:v1";
const MAX = 300;

// 산타의 답장(직접 쓴 문구). 같은 편지에는 같은 답장이 나오도록 내용으로 고릅니다.
const REPLIES = [
  "편지 잘 받았어요. 올해 정말 애썼다는 거, 북극에서도 다 보였답니다. 따뜻한 크리스마스 보내요!",
  "순록들이 편지를 물고 와서 제일 먼저 읽었어요. 소원이 꼭 닿기를, 나도 같이 빌게요.",
  "착한 아이 명단에 이름을 또박또박 적어 두었어요. 크리스마스 아침을 기대해 봐요.",
  "편지에서 쿠키 냄새가 나는 것 같았어요. 마음이 따뜻해지는 편지, 고마워요!",
  "올해 있었던 일들 모두 고생 많았어요. 내년에는 더 많이 웃는 날이 오길 바랄게요.",
];

type Saved = { name: string; text: string; at: number };

function pickReply(text: string) {
  let h = 0;
  for (const ch of text) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return REPLIES[h % REPLIES.length];
}

export default function SantaLetter() {
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<"write" | "flying" | "done">("write");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<Saved[]>([]);
  const [last, setLast] = useState<Saved | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      // 이 기기에 남겨 둔 편지 목록은 마운트 후에 읽습니다.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setSaved(JSON.parse(raw) as Saved[]);
    } catch {
      // 무시
    }
  }, []);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return setError("산타에게 하고 싶은 말을 적어 주세요");
    if (textLength(text) > MAX) return setError(`${MAX}자까지 쓸 수 있어요`);
    const entry: Saved = { name: cleanText(name, 12) || "익명", text: cleanText(text, MAX, true), at: Date.now() };
    const next = [entry, ...saved].slice(0, 10);
    setSaved(next);
    setLast(entry);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // 저장이 막혀도 화면 연출은 계속
    }
    setPhase("flying");
    window.setTimeout(() => setPhase("done"), 1800);
  }

  if (phase !== "write" && last) {
    return (
      <div className="flex flex-col items-center text-center">
        <div className="relative h-56 w-full">
          <svg
            viewBox="0 0 120 80"
            className="absolute left-1/2 top-1/2 h-24 w-36 -translate-x-1/2 -translate-y-1/2 transition-all duration-[1600ms] ease-in"
            style={phase === "flying" ? { transform: "translate(40%, -260%) scale(0.3) rotate(-25deg)", opacity: 0 } : { opacity: 0 }}
            aria-hidden
          >
            <rect x="10" y="10" width="100" height="62" rx="4" fill="#fff6e5" />
            <path d="M10 14 L60 46 L110 14" stroke="#d64545" strokeWidth="3" fill="none" />
          </svg>
          {phase === "done" && (
            <div className="fade-up absolute inset-0 flex items-center justify-center">
              <div className="rotate-[-8deg] rounded-full border-4 border-double border-berry px-6 py-4 text-berry">
                <div className="text-xs tracking-widest">NORTH POLE</div>
                <div className="text-xl font-bold">북극 우체국 접수</div>
              </div>
            </div>
          )}
        </div>
        {phase === "done" && (
          <div className="fade-up w-full">
            <div className="rounded-2xl bg-[#fbf5e8] p-5 text-left text-[#3d2c1f] shadow-xl">
              <div className="text-xs text-[#9b6b45]">산타의 답장</div>
              <p className="mt-2 font-serif text-[16px] leading-7">{last.name}에게, {pickReply(last.text)}</p>
            </div>
            <p className="mt-4 text-xs text-cream/50">이 편지는 이 기기에만 저장돼요. 어디에도 전송되지 않아요.</p>
            <div className="mt-6 grid gap-3">
              <Link href="/wish" className="btn-primary">소원 카드로 친구에게 알리기</Link>
              <button type="button" onClick={() => { setText(""); setPhase("write"); }} className="btn-secondary">
                한 통 더 쓰기
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-8">
      <form onSubmit={onSubmit} noValidate className="grid gap-4 rounded-2xl bg-[#fbf5e8] p-5 text-[#3d2c1f] shadow-xl">
        <div className="font-serif text-lg font-bold text-[#a8432f]">산타 할아버지께</div>
        <label htmlFor="santa-text" className="sr-only">편지 내용</label>
        <textarea
          id="santa-text"
          value={text}
          onChange={(e) => { setText(e.target.value); setError(""); }}
          className="min-h-48 w-full resize-y rounded-xl border border-[#e3d3b5] bg-white/60 p-3 font-serif text-[16px] leading-7 placeholder:text-[#b9a383] focus:border-[#a8432f] focus:outline-none"
          placeholder="올해 저는요…"
        />
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="santa-name" className="shrink-0 font-serif text-sm">보내는 사람</label>
          <input
            id="santa-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-[#e3d3b5] bg-white/60 px-3 py-2 text-right font-serif focus:border-[#a8432f] focus:outline-none"
            placeholder="이름 (선택)"
            autoComplete="off"
          />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-berry" aria-live="polite">{error}</span>
          <CharCount value={text} max={MAX} />
        </div>
        <button type="submit" className="btn-red h-13">북극으로 보내기</button>
      </form>

      {saved.length > 0 && (
        <section aria-labelledby="sent">
          <h2 id="sent" className="mb-3 text-base font-bold text-glow-soft">이 기기에서 보낸 편지</h2>
          <ul className="grid gap-2">
            {saved.map((s) => (
              <li key={s.at} className="rounded-2xl bg-white/5 px-4 py-3 text-sm">
                <div className="text-xs text-cream/50">{new Date(s.at).toLocaleDateString("ko-KR")} · {s.name}</div>
                <div className="mt-1 line-clamp-2 text-cream/80">{s.text}</div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
