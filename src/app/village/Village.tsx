"use client";

import { useState } from "react";
import Sheet from "@/components/Sheet";
import { SHOPS, type Shop } from "@/config/shops";

/** 2.5D(아이소메트릭 느낌) 집 하나. (x, y)는 바닥 가운데. */
function House({ shop, onOpen }: { shop: Shop; onOpen: () => void }) {
  const { x, y, roof, wall } = shop;
  const w = 34; // 반폭
  const h = 34; // 벽 높이
  const d = 18; // 깊이(사선)
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={`${shop.name} 들어가기`}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className="cursor-pointer outline-none transition-transform hover:-translate-y-1 focus-visible:-translate-y-1 [&:focus-visible_.focus-ring]:opacity-100"
    >
      <ellipse className="focus-ring opacity-0" cx={x} cy={y + 6} rx={w + 14} ry={d + 2} fill="none" stroke="#ffcf70" strokeWidth="3" />
      {/* 그림자 */}
      <ellipse cx={x} cy={y + 4} rx={w + 8} ry={10} fill="#000" opacity="0.25" />
      {/* 옆면 */}
      <path d={`M${x + w} ${y} l${d} ${-d / 2} v${-h} l${-d} ${d / 2}z`} fill={wall} opacity="0.7" />
      {/* 앞면 */}
      <rect x={x - w} y={y - h} width={w * 2} height={h} fill={wall} />
      {/* 지붕 */}
      <path d={`M${x - w - 4} ${y - h} L${x} ${y - h - 26} L${x + w + 4} ${y - h}Z`} fill={roof} />
      <path d={`M${x} ${y - h - 26} l${d + 4} ${-d / 2} L${x + w + d + 4} ${y - h - d / 2} L${x + w + 4} ${y - h}Z`} fill={roof} opacity="0.75" />
      {/* 지붕 눈 */}
      <path d={`M${x - 15} ${y - h - 17} L${x} ${y - h - 26} L${x + 15} ${y - h - 17} q-5 3 -10 0 q-5 3 -10 0 q-5 3 -10 0Z`} fill="#f4f7ff" opacity="0.95" />
      <path d={`M${x - w - 4} ${y - h} h${w * 2 + 8}`} stroke="#f4f7ff" strokeWidth="3" strokeLinecap="round" />
      {/* 창과 문 */}
      <rect x={x - w + 7} y={y - h + 8} width="14" height="12" rx="2" fill="#ffcf70" className="twinkle" style={{ animationDuration: "3.5s" }} />
      <rect x={x + w - 21} y={y - h + 8} width="14" height="12" rx="2" fill="#ffcf70" />
      <rect x={x - 6} y={y - 18} width="12" height="18" rx="5" fill="#3b2418" />
      {/* 간판 */}
      <rect x={x - 30} y={y + 8} width="60" height="15" rx="4" fill="#0b1229" opacity="0.85" />
      <text x={x} y={y + 19} textAnchor="middle" fontSize="8.5" fill="#fff6e5" fontWeight="700">
        {shop.name.length > 7 ? shop.name.slice(0, 7) + "…" : shop.name}
      </text>
    </g>
  );
}

export default function Village() {
  const [open, setOpen] = useState<Shop | null>(null);

  return (
    <>
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-night-800/50">
        <svg viewBox="0 0 360 420" className="h-auto w-full" role="group" aria-label="크리스마스 마을. 가게를 눌러 구경할 수 있어요.">
          {/* 바닥(눈 덮인 땅) */}
          <path d="M180 60 L350 200 L180 400 L10 200Z" fill="#e8eefc" />
          <path d="M180 60 L350 200 L180 400 L10 200Z" fill="url(#snowShade)" />
          <defs>
            <linearGradient id="snowShade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#9fb3e6" stopOpacity="0.5" />
            </linearGradient>
          </defs>
          {/* 길 */}
          <path d="M60 200 L180 300 L300 200 L180 110Z" fill="none" stroke="#c7d3f0" strokeWidth="18" strokeLinejoin="round" />
          {/* 가운데 광장 트리 */}
          <g transform="translate(180 212)">
            <ellipse cx="0" cy="4" rx="22" ry="7" fill="#000" opacity="0.2" />
            <path d="M0 -58 L18 -30 H10 L24 -6 H-24 L-10 -30 H-18Z" fill="#2e7d57" />
            <rect x="-4" y="-6" width="8" height="8" fill="#6b4329" />
            <path d="M0 -66 l3 6 6.5 .8-4.8 4.4 1.2 6.4L0 -51.4-5.9 -48.4l1.2-6.4-4.8-4.4 6.5-.8z" fill="#ffcf70" />
            <circle cx="-8" cy="-22" r="2.5" fill="#e8605c" className="bulb" />
            <circle cx="9" cy="-14" r="2.5" fill="#ffcf70" className="bulb" style={{ animationDelay: ".8s" }} />
            <circle cx="-2" cy="-36" r="2.5" fill="#8fb6ff" className="bulb" style={{ animationDelay: "1.6s" }} />
          </g>
          {/* 가로등 */}
          {[
            [120, 200],
            [240, 200],
          ].map(([lx, ly]) => (
            <g key={lx}>
              <rect x={lx - 1.5} y={ly - 30} width="3" height="30" fill="#2b2f45" />
              <circle cx={lx} cy={ly - 32} r="5" fill="#ffe7b0" />
              <circle cx={lx} cy={ly - 32} r="14" fill="#ffcf70" opacity="0.2" />
            </g>
          ))}
          {SHOPS.map((s) => (
            <House key={s.id} shop={s} onOpen={() => setOpen(s)} />
          ))}
        </svg>
      </div>

      <ul className="mt-4 grid grid-cols-2 gap-2" aria-label="가게 목록">
        {SHOPS.map((s) => (
          <li key={s.id}>
            <button type="button" onClick={() => setOpen(s)} className="flex w-full items-center gap-2 rounded-2xl bg-white/5 px-3 py-3 text-left text-sm hover:bg-white/10">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: s.roof }} aria-hidden />
              {s.name}
            </button>
          </li>
        ))}
      </ul>

      <Sheet open={!!open} title={open?.name ?? ""} onClose={() => setOpen(null)}>
        {open && (
          <div className="grid gap-3">
            <p className="text-sm text-cream/70">{open.tagline}</p>
            {open.products.map((p, i) => (
              <div key={i} className="flex items-center gap-3 rounded-2xl bg-white/5 p-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl" style={{ background: open.roof }} aria-hidden>
                  <svg width="26" height="26" viewBox="0 0 24 24">
                    <rect x="4" y="9" width="16" height="11" rx="1.5" fill="#fff6e5" />
                    <rect x="3" y="6" width="18" height="4" rx="1" fill="#fff6e5" opacity="0.8" />
                    <rect x="11" y="6" width="2" height="14" fill={open.roof} />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{p.title}</div>
                  <div className="text-xs text-cream/60">{p.desc}</div>
                </div>
                {p.url ? (
                  <a href={p.url} target="_blank" rel="noopener noreferrer sponsored" className="btn-secondary min-h-9 px-3 text-xs">
                    보러 가기
                  </a>
                ) : (
                  <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs text-cream/60">준비 중</span>
                )}
              </div>
            ))}
            <p className="text-xs text-cream/45">상품과 링크는 아직 준비 중이에요.</p>
          </div>
        )}
      </Sheet>
    </>
  );
}
