"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { remaining } from "@/lib/letter";

type Props = { target: number; compact?: boolean; onDone?: () => void };

export default function Countdown({ target, compact = false, onDone }: Props) {
  const { t, lang } = useI18n();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => {
      const n = Date.now();
      setNow(n);
      if (n >= target) onDone?.();
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [target, onDone]);

  if (now === null) {
    return <span className="inline-block h-6 w-40 animate-pulse rounded bg-white/10" aria-hidden />;
  }
  const r = remaining(target, now);
  if (compact) {
    return (
      <span>
        {r.days > 0 ? `${r.days}${lang === "ko" ? "일" : "d"} ` : ""}
        {String(r.hours).padStart(2, "0")}:{String(r.minutes).padStart(2, "0")}:
        {String(r.seconds).padStart(2, "0")}
      </span>
    );
  }
  const units = [
    { v: r.days, l: t.units.days },
    { v: r.hours, l: t.units.hours },
    { v: r.minutes, l: t.units.minutes },
    { v: r.seconds, l: t.units.seconds },
  ];
  return (
    <div className="flex justify-center gap-2" role="timer" aria-live="off">
      {units.map((u) => (
        <div key={u.l} className="min-w-14 rounded-xl border border-white/10 bg-night-950/60 px-2 py-2 text-center">
          <div className="font-mono text-2xl font-bold tabular-nums text-glow">{String(u.v).padStart(2, "0")}</div>
          <div className="text-[11px] text-cream/60">{u.l}</div>
        </div>
      ))}
    </div>
  );
}
