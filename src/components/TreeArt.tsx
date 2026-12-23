/** 트리 본체 SVG (viewBox 0 0 300 360). 오너먼트 자리는 lib/tree.ts의 SLOTS 좌표와 맞춥니다. */
export default function TreeArt() {
  return (
    <svg viewBox="0 0 300 360" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="leaf" x1="0" x2="1">
          <stop offset="0%" stopColor="#2e8a5e" />
          <stop offset="55%" stopColor="#25744f" />
          <stop offset="100%" stopColor="#1a5a3c" />
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="10%" r="50%">
          <stop offset="0%" stopColor="#ffcf70" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffcf70" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="150" cy="62" rx="92" ry="58" fill="url(#glow)" />
      {/* 받침 눈 */}
      <ellipse cx="150" cy="342" rx="130" ry="14" fill="#e8eefc" opacity="0.9" />
      {/* 줄기 */}
      <rect x="134" y="310" width="32" height="34" rx="3" fill="#6b4329" />
      {/* 잎 3단 */}
      <path d="M150 52 L210 132 H186 L236 206 H206 L262 300 Q150 322 38 300 L94 206 H64 L114 132 H90 Z" fill="url(#leaf)" />
      <path d="M90 132 Q150 146 210 132 M64 206 Q150 224 236 206" stroke="#1a5a3c" strokeWidth="5" fill="none" opacity="0.6" />
      {/* 눈 덮인 가장자리 */}
      <path d="M118 128 q8 6 16 0 q8 6 16 0 q8 6 16 0 q8 6 16 0" stroke="#f4f7ff" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.85" />
      <path d="M92 202 q10 7 20 0 q10 7 20 0 q10 7 20 0 q10 7 20 0 q10 7 20 0" stroke="#f4f7ff" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.85" />
      {/* 가랜드 */}
      <path d="M100 118 Q150 150 200 120" stroke="#ffcf70" strokeWidth="2" fill="none" strokeDasharray="1 6" strokeLinecap="round" />
      <path d="M78 186 Q150 226 222 188" stroke="#ffcf70" strokeWidth="2" fill="none" strokeDasharray="1 6" strokeLinecap="round" />
      <path d="M58 270 Q150 318 244 272" stroke="#ffcf70" strokeWidth="2" fill="none" strokeDasharray="1 6" strokeLinecap="round" />
      {/* 꼭대기 별 */}
      <path d="M150 14 l8.4 17.4 19.2 2.4 -14.2 13.2 3.7 19 -17.1 -9.4 -17.1 9.4 3.7 -19 -14.2 -13.2 19.2 -2.4z" fill="#ffcf70" stroke="#f5b84a" strokeWidth="2" strokeLinejoin="round" className="twinkle" style={{ animationDuration: "2.6s" }} />
    </svg>
  );
}
