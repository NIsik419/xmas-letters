import { dict } from "@/i18n/dict";
import type { Wish } from "@/lib/wish";

const STYLES = [
  { bg: "linear-gradient(180deg,#26346e,#111a3e)", accent: "#ffcf70" },
  { bg: "linear-gradient(180deg,#3a5a8f,#1c2c55)", accent: "#cfe6ff" },
  { bg: "linear-gradient(180deg,#6b2f2a,#2c1412)", accent: "#ffb648" },
  { bg: "linear-gradient(180deg,#1b1f4a,#3a1f3e 70%,#5a2a2a)", accent: "#ffb45c" },
] as const;

/** 소원 카드. style 0 별빛 / 1 눈송이 / 2 촛불 / 3 새해 등불 */
export default function WishCard({ wish }: { wish: Wish }) {
  const s = STYLES[wish.style];
  return (
    <figure className="relative overflow-hidden rounded-3xl p-6 text-center shadow-2xl" style={{ background: s.bg }}>
      <svg viewBox="0 0 120 80" className="mx-auto h-24 w-36" aria-hidden>
        {wish.style === 0 && (
          <>
            <path d="M60 6l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z" fill={s.accent} className="twinkle" style={{ animationDuration: "2.4s" }} />
            <circle cx="20" cy="20" r="2" fill="#fff" className="twinkle" />
            <circle cx="100" cy="30" r="2.5" fill="#fff" className="twinkle" style={{ animationDelay: "1s" }} />
            <circle cx="88" cy="68" r="1.6" fill="#fff" className="twinkle" style={{ animationDelay: "0.5s" }} />
          </>
        )}
        {wish.style === 1 && (
          <g stroke={s.accent} strokeWidth="3" strokeLinecap="round" fill="none" className="float-y">
            <path d="M60 6V74M30 23l60 34M30 57l60-34" />
            <path d="M52 12l8 8 8-8M52 68l8-8 8 8" />
          </g>
        )}
        {wish.style === 3 && (
          <g className="float-y">
            {[
              [60, 40, 1],
              [24, 30, 0.6],
              [96, 24, 0.55],
            ].map(([x, y, k], i) => (
              <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
                <circle r="30" fill={s.accent} opacity="0.18" />
                <path d="M-14 -20 H14 L10 20 H-10Z" fill={s.accent} />
                <rect x="-6" y="8" width="12" height="9" fill="#ffe39a" />
                <rect x="-15" y="-23" width="30" height="4" rx="1" fill="#8a3a2a" />
              </g>
            ))}
          </g>
        )}
        {wish.style === 2 && (
          <>
            <rect x="50" y="36" width="20" height="40" rx="3" fill="#f7eedc" />
            <path d="M60 8 C52 20 54 30 60 34 C66 30 68 20 60 8Z" fill={s.accent} className="bulb" />
            <path d="M60 18 C57 24 58 29 60 31 C62 29 63 24 60 18Z" fill="#fff3c4" />
          </>
        )}
      </svg>
      <figcaption className="mt-2 text-xs tracking-widest text-cream/60">{wish.style === 3 ? "MY NEW YEAR WISH" : "MY CHRISTMAS WISH"}</figcaption>
      <blockquote className="mt-4 whitespace-pre-wrap font-serif text-xl font-bold leading-relaxed text-cream">“{wish.wish}”</blockquote>
      <div className="mt-5 text-sm" style={{ color: s.accent }}>
        {dict[wish.lang].wish.of(wish.name)}
      </div>
    </figure>
  );
}
