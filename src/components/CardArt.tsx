import type { CardDesign } from "@/lib/card";

/** 카드 앞면 배경(디자인 6종, 뒤 3종은 서울 풍경). 모두 직접 그린 SVG/그라디언트. */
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
  namsan: {
    bg: "linear-gradient(180deg, #121a45 0%, #2b2f6e 70%, #4a3f7a 100%)",
    ink: "#26244a",
    paper: "#f7f6ff",
    accent: "#5b54c9",
  },
  hanok: {
    bg: "linear-gradient(180deg, #2a3a5e 0%, #4a5a80 100%)",
    ink: "#3a2a22",
    paper: "#fffaf2",
    accent: "#9a3b2f",
  },
  hanriver: {
    bg: "linear-gradient(180deg, #0c1533 0%, #13264f 60%, #0a1a36 100%)",
    ink: "#1c2b45",
    paper: "#f3f8ff",
    accent: "#2f6fb5",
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
      {design === "namsan" && (
        <svg viewBox="0 0 200 140" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 22 }, (_, i) => (
            <circle key={i} cx={(i * 53) % 200} cy={(i * 23) % 70} r={(i % 3) * 0.6 + 0.6} fill="#fff" opacity="0.7" />
          ))}
          <path d="M0 140 V96 Q40 70 80 82 Q100 58 120 80 Q160 68 200 92 V140Z" fill="#1c2558" />
          <rect x="98" y="34" width="4" height="40" fill="#e9ecfb" />
          <rect x="90" y="46" width="20" height="7" rx="2" fill="#e9ecfb" />
          <rect x="92" y="48" width="16" height="2.5" fill="#ffcf70" />
          <rect x="99.3" y="22" width="1.4" height="14" fill="#e9ecfb" />
          {Array.from({ length: 14 }, (_, i) => (
            <rect key={`b${i}`} x={i * 15} y={112 - ((i * 37) % 22)} width="12" height={40} fill={i % 2 ? "#141b3f" : "#18204a"} />
          ))}
          {Array.from({ length: 30 }, (_, i) => (
            <rect key={`w${i}`} x={(i * 29) % 196 + 2} y={116 + ((i * 7) % 18)} width="2" height="3" fill="#ffcf70" opacity="0.8" />
          ))}
          <circle cx="160" cy="26" r="9" fill="#fff4cc" />
        </svg>
      )}
      {design === "hanok" && (
        <svg viewBox="0 0 200 140" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 26 }, (_, i) => (
            <circle key={i} cx={(i * 41) % 200} cy={(i * 31) % 90} r={(i % 3) + 0.8} fill="#fff" opacity="0.7" />
          ))}
          <path d="M28 70 Q100 52 172 70 Q166 62 160 58 Q100 42 40 58 Q34 62 28 70Z" fill="#3a3540" />
          <path d="M30 66 Q100 50 170 66 Q164 59 158 56 Q100 44 42 56 Q36 59 30 66Z" fill="#f4f7ff" />
          <rect x="44" y="70" width="112" height="40" fill="#c9a77a" />
          {[52, 80, 108, 136].map((x) => (
            <rect key={x} x={x} y="76" width="20" height="26" fill="#ffdf9e" stroke="#7a4f2f" strokeWidth="1.5" />
          ))}
          {[52, 80, 108, 136].map((x) => (
            <path key={`l${x}`} d={`M${x + 10} 76 V102 M${x} 89 H${x + 20}`} stroke="#7a4f2f" strokeWidth="0.8" />
          ))}
          <rect x="38" y="108" width="124" height="6" fill="#8a6a4a" />
          <path d="M0 122 Q60 112 120 120 T200 116 V140 H0Z" fill="#eef3ff" />
          <circle cx="40" cy="30" r="8" fill="#fff4cc" />
        </svg>
      )}
      {design === "hanriver" && (
        <svg viewBox="0 0 200 140" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 24 }, (_, i) => (
            <circle key={i} cx={(i * 47) % 200} cy={(i * 19) % 50} r="0.8" fill="#fff" opacity="0.8" />
          ))}
          {Array.from({ length: 16 }, (_, i) => (
            <rect key={`b${i}`} x={i * 13} y={58 - ((i * 29) % 26)} width="11" height="40" fill={i % 2 ? "#1a2650" : "#22305e"} />
          ))}
          <rect x="0" y="86" width="200" height="54" fill="#0a1736" />
          <path d="M0 92 Q100 64 200 92" fill="none" stroke="#8fb6ff" strokeWidth="2" />
          {Array.from({ length: 9 }, (_, i) => (
            <path key={`c${i}`} d={`M${10 + i * 22} ${92 - Math.sin(((10 + i * 22) / 200) * Math.PI) * 28 + 2} V92`} stroke="#8fb6ff" strokeWidth="0.8" opacity="0.6" />
          ))}
          {Array.from({ length: 18 }, (_, i) => (
            <circle key={`l${i}`} cx={6 + i * 11.5} cy={92 - Math.sin(((6 + i * 11.5) / 200) * Math.PI) * 28} r="1.6" fill={["#ffcf70", "#ff8fb1", "#7fe0a8", "#8fb6ff"][i % 4]} />
          ))}
          {Array.from({ length: 18 }, (_, i) => (
            <rect key={`r${i}`} x={6 + i * 11.5 - 0.6} y={100 + (i % 3) * 4} width="1.2" height={10 + (i % 4) * 3} fill={["#ffcf70", "#ff8fb1", "#7fe0a8", "#8fb6ff"][i % 4]} opacity="0.35" />
          ))}
        </svg>
      )}
    </div>
  );
}
