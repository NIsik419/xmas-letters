/** 랜딩 일러스트: 눈 덮인 작은 우체국과 트리. 직접 그린 SVG. */
export default function HeroArt({ label }: { label: string }) {
  return (
    <svg viewBox="0 0 320 200" className="h-auto w-full" role="img" aria-label={label}>
      <defs>
        <radialGradient id="win" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#fff2c4" />
          <stop offset="100%" stopColor="#ffb648" />
        </radialGradient>
        <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f4f7ff" />
          <stop offset="100%" stopColor="#c9d4f2" />
        </linearGradient>
      </defs>
      {/* 언덕 */}
      <path d="M0 170 Q80 150 160 162 T320 158 V200 H0Z" fill="url(#ground)" />
      {/* 집 몸체 */}
      <rect x="96" y="96" width="128" height="74" rx="4" fill="#8b3a3a" />
      <rect x="96" y="96" width="128" height="74" rx="4" fill="url(#brick)" opacity="0" />
      {/* 지붕 */}
      <path d="M84 100 L160 52 L236 100 Z" fill="#3a2a4a" />
      <path d="M80 102 Q120 92 160 54 Q200 92 240 102 Q232 110 160 100 Q88 110 80 102Z" fill="#f4f7ff" />
      {/* 굴뚝 */}
      <rect x="196" y="58" width="16" height="26" fill="#5b3a3a" />
      <rect x="193" y="54" width="22" height="7" rx="3" fill="#f4f7ff" />
      {/* 창문 */}
      <rect x="108" y="112" width="30" height="26" rx="3" fill="url(#win)" className="twinkle" style={{ animationDuration: "4s" }} />
      <rect x="182" y="112" width="30" height="26" rx="3" fill="url(#win)" />
      <path d="M123 112v26M108 125h30M197 112v26M182 125h30" stroke="#8b3a3a" strokeWidth="2" />
      {/* 문 */}
      <rect x="147" y="122" width="26" height="48" rx="12" fill="#2b1f2f" />
      <circle cx="166" cy="148" r="2" fill="#ffcf70" />
      {/* 리스 */}
      <circle cx="160" cy="84" r="9" fill="none" stroke="#2e7d57" strokeWidth="5" />
      <circle cx="160" cy="92" r="2.5" fill="#d64545" />
      {/* 우체통 */}
      <rect x="246" y="128" width="20" height="30" rx="8" fill="#d64545" />
      <rect x="252" y="158" width="8" height="14" fill="#5b3a3a" />
      <rect x="249" y="136" width="14" height="3" rx="1.5" fill="#2b1f2f" />
      <rect x="244" y="124" width="24" height="7" rx="3.5" fill="#f4f7ff" />
      {/* 트리 */}
      <g transform="translate(40 70)">
        <path d="M24 0 L46 36 H34 L52 64 H38 L58 96 H-10 L10 64 H-4 L14 36 H2 Z" fill="#2e7d57" />
        <path d="M24 0 L46 36 H34 L52 64 H38 L58 96 H24Z" fill="#1d5a3e" opacity="0.5" />
        <rect x="18" y="96" width="12" height="10" fill="#5b3a3a" />
        <circle cx="16" cy="44" r="3" fill="#ffcf70" className="bulb" />
        <circle cx="36" cy="58" r="3" fill="#e8605c" className="bulb" style={{ animationDelay: "0.6s" }} />
        <circle cx="10" cy="78" r="3" fill="#8fb6ff" className="bulb" style={{ animationDelay: "1.2s" }} />
        <circle cx="42" cy="84" r="3" fill="#ffcf70" className="bulb" style={{ animationDelay: "1.8s" }} />
        <path d="M24 -8 l2.4 5 5.4.6-4 3.6 1.1 5.3-4.9-2.7-4.9 2.7 1.1-5.3-4-3.6 5.4-.6z" fill="#ffcf70" />
      </g>
      {/* 날아가는 편지 */}
      <g className="float-y">
        <rect x="236" y="40" width="34" height="22" rx="2" fill="#fff6e5" transform="rotate(-12 253 51)" />
        <path d="M237 44 L253 55 L269 40" stroke="#d64545" strokeWidth="2" fill="none" transform="rotate(-12 253 51)" />
      </g>
    </svg>
  );
}
