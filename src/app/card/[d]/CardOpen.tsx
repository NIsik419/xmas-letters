"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CardArt, { DESIGN_STYLES } from "@/components/CardArt";
import type { Card } from "@/lib/card";
import { useI18n } from "@/i18n/client";

type Stage = 0 | 1 | 2 | 3 | 4;
// 0 봉인됨 → 1 뚜껑 열림 → 2 카드가 올라옴 → 3 카드 크게(표지 닫힘) → 4 표지 넘김

export default function CardOpen({ card }: { card: Card }) {
  const { t } = useI18n();
  const [stage, setStage] = useState<Stage>(0);
  const timers = useRef<number[]>([]);
  const style = DESIGN_STYLES[card.design];

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  function open() {
    if (stage !== 0) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setStage(4);
      return;
    }
    setStage(1);
    timers.current.push(
      window.setTimeout(() => setStage(2), 650),
      window.setTimeout(() => setStage(3), 1650),
      window.setTimeout(() => setStage(4), 2350),
    );
  }

  function replay() {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setStage(0);
  }

  const arrived = t.card.arrived(card.from);
  const replyHref = `/card/new?to=${encodeURIComponent(card.from)}&from=${encodeURIComponent(card.to)}`;

  return (
    <div className="flex flex-1 flex-col items-center">
      {stage < 3 ? (
        <div className="flex w-full flex-1 flex-col items-center justify-center pb-10">
          <h1 className="mb-8 text-center text-sm font-normal text-cream/70">
            {arrived.pre}
            <span className="font-semibold text-glow-soft">{arrived.name}</span>
            {arrived.post}
          </h1>
          <button
            type="button"
            onClick={open}
            aria-label={t.card.openEnvelope(card.to)}
            className="relative aspect-[3/2] w-[min(340px,86vw)] cursor-pointer"
            style={{ perspective: 1200 }}
          >
            {/* 봉투 뒷면 */}
            <span className="absolute inset-0 rounded-lg bg-[#dcc59d] shadow-2xl" />
            {/* 카드 */}
            <span
              className="absolute inset-x-[7%] top-[7%] bottom-[7%] overflow-hidden rounded-md shadow-lg transition-transform duration-[900ms] ease-out"
              style={{ transform: stage >= 2 ? "translateY(-62%)" : "translateY(0)", zIndex: 10 }}
            >
              <CardArt design={card.design} className="h-full w-full" />
            </span>
            {/* 앞 주머니 */}
            <span
              className="absolute inset-0 rounded-lg"
              style={{
                zIndex: 20,
                clipPath: "polygon(0 34%, 50% 66%, 100% 34%, 100% 100%, 0 100%)",
                background: "linear-gradient(160deg, #f6e8cc 0%, #ecd6ae 100%)",
              }}
            />
            <span
              className="absolute inset-x-0 bottom-[10%] z-20 text-center font-serif text-lg font-bold"
              style={{ color: "#6b4a2b" }}
            >
              To. {card.to}
            </span>
            {/* 뚜껑 */}
            <span
              className="absolute inset-x-0 top-0 h-[64%] origin-top transition-transform duration-[650ms] ease-in-out"
              style={{
                zIndex: stage >= 1 ? 5 : 30,
                transform: stage >= 1 ? "rotateX(180deg)" : "rotateX(0deg)",
                clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                background: "linear-gradient(180deg, #e7d1a8 0%, #d8bd8e 100%)",
              }}
            />
            {/* 밀랍 봉인 */}
            <span
              className="absolute left-1/2 top-[56%] z-40 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-opacity duration-300"
              style={{
                opacity: stage >= 1 ? 0 : 1,
                background: "radial-gradient(circle at 35% 35%, #ef6b5f 0%, #b52f2f 70%)",
                boxShadow: "0 2px 6px rgba(0,0,0,0.35), inset 0 -2px 4px rgba(0,0,0,0.25)",
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
                <path
                  d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 3 3-3M9 20l3-3 3 3"
                  stroke="#ffd9d3"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
            </span>
          </button>
          <p className="mt-8 animate-pulse text-sm text-glow-soft" aria-hidden={stage !== 0}>
            {stage === 0 ? t.card.tapToOpen : "\u00a0"}
          </p>
        </div>
      ) : (
        <div className="fade-up w-full">
          <h1 className="sr-only">{t.card.heading1(card.from)}</h1>
          <article
            className="relative mx-auto w-full"
            style={{ perspective: 1600 }}
            aria-label={t.card.cardOf(card.from, card.to)}
          >
            {/* 속지 */}
            <div
              className="relative min-h-[420px] rounded-2xl p-6 shadow-2xl"
              style={{ background: style.paper, color: style.ink, border: `6px solid ${style.accent}22` }}
            >
              <div className="font-serif text-lg font-bold" style={{ color: style.accent }}>
                To. {card.to}
              </div>
              <p className="mt-5 whitespace-pre-wrap font-serif text-[17px] leading-8">{card.message}</p>
              <div className="mt-8 text-right font-serif text-lg font-bold" style={{ color: style.accent }}>
                From. {card.from}
              </div>
              <svg className="absolute bottom-4 left-5 opacity-60" width="40" height="40" viewBox="0 0 24 24" aria-hidden>
                <path d="M12 2l1.8 5.5H19l-4.3 3.2 1.6 5.4L12 12.8 7.7 16.1l1.6-5.4L5 7.5h5.2z" fill={style.accent} />
              </svg>
            </div>
            {/* 표지 */}
            <div
              aria-hidden
              className="absolute inset-0 origin-top overflow-hidden rounded-2xl shadow-2xl"
              style={{
                transform: stage >= 4 ? "rotateX(-178deg)" : "rotateX(0deg)",
                opacity: stage >= 4 ? 0 : 1,
                transition: "transform 1.1s cubic-bezier(.3,.7,.2,1), opacity 0.35s ease 0.85s",
                backfaceVisibility: "hidden",
                pointerEvents: "none",
              }}
            >
              <CardArt design={card.design} className="h-full w-full" />
              <div className="absolute inset-x-0 top-[38%] text-center">
                <div className="font-serif text-3xl font-bold text-white drop-shadow">Merry Christmas</div>
                <div className="mt-2 text-sm text-white/85">To. {card.to}</div>
              </div>
            </div>
          </article>

          <div className="mt-8 grid gap-3" style={{ opacity: stage >= 4 ? 1 : 0, transition: "opacity .5s ease 1s" }}>
            <Link href={replyHref} className="btn-primary">
              {t.card.reply(card.from)}
            </Link>
            <div className="grid grid-cols-2 gap-3">
              <Link href="/tree/new" className="btn-secondary">
                {t.card.myTree}
              </Link>
              <button type="button" onClick={replay} className="btn-secondary">
                {t.card.replay}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
