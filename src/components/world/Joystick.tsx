"use client";

import { useRef, useState } from "react";

/**
 * 화면 왼쪽 아래 가상 조이스틱. 값은 x(오른쪽+), y(위쪽+) -1~1.
 * 엄지 닿는 크기(124px), 대기 시 은은한 투명도, 입체 손잡이 질감.
 */
export default function Joystick({ label, onMove }: { label: string; onMove: (x: number, y: number) => void }) {
  const base = useRef<HTMLDivElement>(null);
  const id = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const R = 42;

  function update(e: React.PointerEvent) {
    const el = base.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > R) {
      dx = (dx / d) * R;
      dy = (dy / d) * R;
    }
    setKnob({ x: dx, y: dy });
    onMove(dx / R, -dy / R);
  }
  function end() {
    id.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  }

  const nx = knob.x / R;
  const ny = knob.y / R;
  const sprinting = active && Math.hypot(nx, ny) > 0.9;

  return (
    <div
      ref={base}
      role="application"
      aria-label={label}
      className={`relative h-[124px] w-[124px] touch-none select-none rounded-full border transition-opacity duration-150 ${
        active ? "opacity-100" : "opacity-75"
      } ${sprinting ? "border-glow/80 bg-night-950/75" : "border-glow-soft/30 bg-night-950/60"}`}
      onPointerDown={(e) => {
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        setActive(true);
        update(e);
      }}
      onPointerMove={(e) => id.current === e.pointerId && update(e)}
      onPointerUp={end}
      onPointerCancel={end}
      data-joystick
    >
      {/* 안쪽 가이드 링 */}
      <div className="pointer-events-none absolute inset-[14px] rounded-full border border-cream/15" aria-hidden />
      {/* 4방향 미세 화살표 */}
      <svg viewBox="0 0 124 124" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        <path d="M58 14 L62 9 L66 14" fill="none" stroke="#ffe7b0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity={ny < -0.25 ? 0.95 : 0.35} />
        <path d="M58 110 L62 115 L66 110" fill="none" stroke="#ffe7b0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity={ny > 0.25 ? 0.95 : 0.35} />
        <path d="M14 58 L9 62 L14 66" fill="none" stroke="#ffe7b0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity={nx < -0.25 ? 0.95 : 0.35} />
        <path d="M110 58 L115 62 L110 66" fill="none" stroke="#ffe7b0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity={nx > 0.25 ? 0.95 : 0.35} />
      </svg>

      {/* 손잡이(질감 있는 돔형 엄지 패드) */}
      <div
        className={`pointer-events-none absolute left-1/2 top-1/2 flex h-[54px] w-[54px] items-center justify-center rounded-full border ${
          active ? "" : "transition-transform duration-150 ease-out"
        } ${sprinting ? "border-glow" : "border-cream/70"}`}
        style={{
          transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
          background: sprinting
            ? "radial-gradient(circle at 34% 28%, #fffbe8 0%, #ffd778 58%, #d69838 100%)"
            : "radial-gradient(circle at 34% 28%, #fffcf4 0%, #f1dec0 58%, #c9ab79 100%)",
          boxShadow: "inset 0 2px 3px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(72,48,20,0.35)",
        }}
        aria-hidden
      >
        {/* 엄지 미끄럼 방지 동심원 질감 */}
        <svg viewBox="0 0 40 40" className="h-9 w-9 opacity-40">
          <circle cx="20" cy="20" r="14" fill="none" stroke="#6b4a24" strokeWidth="1.2" strokeDasharray="3 2.5" />
          <circle cx="20" cy="20" r="9" fill="none" stroke="#6b4a24" strokeWidth="1.2" />
          <circle cx="20" cy="20" r="3.5" fill="#6b4a24" opacity="0.55" />
        </svg>
      </div>
    </div>
  );
}
