import type { CardDesign } from "@/lib/card";

/** 카드 앞면 배경(디자인 3종). 모두 직접 그린 SVG/그라디언트. */
export const DESIGN_STYLES: Record<CardDesign, { bg: string; ink: string; paper: string; accent: string }> = {
  snowy: {
    bg: "linear-gradient(180deg, #1b2b5c 0%, #0e1838 100%)",
    ink: "#2a2f45",
    paper: "#f7f9ff",
    accent: "#4d6bd8",
  },
  cozy: {
    bg: "linear-gradient(180deg, #c9532f 0%, #8a2e22 100%)",
    ink: "#4a2a1f",
    paper: "#fff4e3",
    accent: "#c9532f",
  },
  forest: {
    bg: "linear-gradient(180deg, #24664a 0%, #123726 100%)",
    ink: "#21352b",
    paper: "#f6fbf3",
    accent: "#2e7d57",
  },
};

export default function CardArt({ design, className = "" }: { design: CardDesign; className?: string }) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: DESIGN_STYLES[design].bg }} aria-hidden>
      {design === "snowy" && (
        <svg viewBox="0 0 200 140" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 28 }, (_, i) => (
            <circle key={i} cx={(i * 47) % 200} cy={(i * 29) % 110} r={(i % 3) + 1} fill="#fff" opacity={0.5 + (i % 3) * 0.15} />
          ))}
          <path d="M0 112 Q50 96 100 108 T200 102 V140 H0Z" fill="#eef3ff" />
          <path d="M0 124 Q60 112 120 122 T200 118 V140 H0Z" fill="#d6e0fb" />
          <circle cx="160" cy="28" r="12" fill="#fff4cc" />
        </svg>
      )}
      {design === "cozy" && (
        <svg viewBox="0 0 200 140" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={`v${i}`} x={i * 22} y="0" width="8" height="140" fill="#000" opacity="0.08" />
          ))}
          {Array.from({ length: 7 }, (_, i) => (
            <rect key={`h${i}`} x="0" y={i * 22} width="200" height="8" fill="#ffd9a0" opacity="0.1" />
          ))}
          <rect x="60" y="66" width="80" height="60" rx="6" fill="#3b1f18" />
          <path d="M84 120 Q90 92 100 104 Q104 84 112 100 Q120 90 118 120Z" fill="#ffb648" />
          <path d="M92 120 Q98 104 102 110 Q106 100 110 120Z" fill="#fff0b8" />
          <rect x="52" y="58" width="96" height="10" rx="3" fill="#5b3328" />
        </svg>
      )}
      {design === "forest" && (
        <svg viewBox="0 0 200 140" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
          {[20, 60, 100, 140, 180].map((x, i) => (
            <path
              key={x}
              d={`M${x} ${30 + (i % 2) * 14} l22 50 h-12 l18 40 h-56 l18 -40 h-12z`}
              fill={i % 2 ? "#1a4d36" : "#2e7d57"}
            />
          ))}
          <path d="M100 8 l4 9 10 1-7.5 6.7 2.2 9.8-8.7-5-8.7 5 2.2-9.8L86 18l10-1z" fill="#ffcf70" />
          <path d="M0 128 H200 V140 H0Z" fill="#eaf4ee" />
        </svg>
      )}
    </div>
  );
}
