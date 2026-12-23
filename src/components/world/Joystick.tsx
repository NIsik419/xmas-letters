"use client";

import { useRef, useState } from "react";

/** 화면 왼쪽 아래 가상 조이스틱. 값은 x(오른쪽+), y(위쪽+) -1~1 */
export default function Joystick({ label, onMove }: { label: string; onMove: (x: number, y: number) => void }) {
  const base = useRef<HTMLDivElement>(null);
  const id = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const R = 52;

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
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  }

  return (
    <div
      ref={base}
      role="application"
      aria-label={label}
      className="relative h-[136px] w-[136px] touch-none select-none rounded-full border border-white/25 bg-night-950/35 backdrop-blur-sm"
      onPointerDown={(e) => {
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => id.current === e.pointerId && update(e)}
      onPointerUp={end}
      onPointerCancel={end}
      data-joystick
    >
      <div
        className="absolute left-1/2 top-1/2 h-14 w-14 rounded-full border border-white/40 bg-cream/80 shadow-lg"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
        aria-hidden
      />
    </div>
  );
}
