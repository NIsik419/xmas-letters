"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { QUESTIONS, scoreType } from "@/lib/seoul/typeTest";
import { useI18n } from "@/i18n/client";

export default function TypeTest() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [step, setStep] = useState(-1);
  const [picks, setPicks] = useState<number[]>([]);
  if (step < 0) {
    return (
      <button type="button" className="btn-red h-14 w-full text-lg" onClick={() => setStep(0)} data-type-start>
        {t.seoul.type.start}
      </button>
    );
  }
  const q = QUESTIONS[step];
  function pick(i: number) {
    const next = [...picks, i];
    if (step + 1 < QUESTIONS.length) {
      setPicks(next);
      setStep(step + 1);
    } else {
      router.push(`/seoul/type/${scoreType(next)}?l=${lang}`);
    }
  }
  return (
    <section className="fade-up grid gap-4" key={step} data-type-step={step}>
      <div className="flex items-center gap-3">
        <span className="text-xs text-cream/60">{t.seoul.type.step(step + 1, QUESTIONS.length)}</span>
        <span className="h-1.5 flex-1 rounded-full bg-white/10">
          <span className="block h-1.5 rounded-full bg-glow" style={{ width: `${((step + 1) / QUESTIONS.length) * 100}%` }} />
        </span>
      </div>
      <h2 className="font-serif text-xl font-bold leading-snug">{q.q[lang]}</h2>
      <div className="grid gap-2">
        {q.answers.map((a, i) => (
          <button key={i} type="button" onClick={() => pick(i)} className="rounded-2xl bg-white/5 px-4 py-4 text-left text-[15px] hover:bg-white/10">
            {a.text[lang]}
          </button>
        ))}
      </div>
    </section>
  );
}
