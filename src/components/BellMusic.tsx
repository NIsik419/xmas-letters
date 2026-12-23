"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";

/**
 * 저작권 음원 없이 WebAudio로 합성한 종소리. 사용자가 버튼을 눌러야만 켜집니다.
 * 5음계에서 음을 골라 은은한 종소리를 반복합니다(특정 곡이 아님).
 */
const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C5 D5 E5 G5 A5 C6
const PATTERN = [0, 2, 4, 2, 3, 5, 4, 2, 1, 3, 2, 0];

function bell(ctx: AudioContext, out: AudioNode, freq: number, when: number) {
  // 종 특유의 비정수 배음
  const partials: Array<[number, number, number]> = [
    [1, 0.6, 2.2],
    [2.76, 0.25, 1.2],
    [5.4, 0.12, 0.6],
    [8.93, 0.05, 0.35],
  ];
  for (const [ratio, amp, dur] of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq * ratio;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(amp, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(g).connect(out);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  }
}

export default function BellMusic() {
  const { t } = useI18n();
  const [on, setOn] = useState(false);
  const [supported, setSupported] = useState(true);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const stepRef = useRef(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      ctxRef.current?.close();
    };
  }, []);

  async function start() {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) {
      setSupported(false);
      return;
    }
    if (!ctxRef.current) {
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = 0.18;
      master.connect(ctx.destination);
      ctxRef.current = ctx;
      masterRef.current = master;
    }
    const ctx = ctxRef.current;
    await ctx.resume();
    const tick = () => {
      const i = stepRef.current++ % PATTERN.length;
      bell(ctx, masterRef.current!, SCALE[PATTERN[i]], ctx.currentTime + 0.02);
      if (i % 4 === 3) bell(ctx, masterRef.current!, SCALE[PATTERN[i]] / 2, ctx.currentTime + 0.03);
    };
    tick();
    timerRef.current = window.setInterval(tick, 560);
    setOn(true);
  }

  async function stop() {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    await ctxRef.current?.suspend();
    setOn(false);
  }

  if (!supported) return <span className="text-xs text-cream/50">{t.village.noAudio}</span>;

  return (
    <button
      type="button"
      onClick={on ? stop : start}
      aria-pressed={on}
      className={`relative z-10 inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm ${
        on ? "border-glow bg-night-900 text-glow" : "border-white/20 bg-night-900 text-cream/80"
      }`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
        <path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6Z" fill="currentColor" />
        <circle cx="12" cy="19.5" r="2" fill="currentColor" />
      </svg>
      {on ? t.village.bellOff : t.village.bellOn}
    </button>
  );
}
