import { countryOf } from "@/lib/seoul/countries";
import type { OrnamentType } from "@/lib/tree";
import FlagFill from "./FlagFill";

/** 오너먼트 13종(국기 포함). viewBox 0 0 40 40, 직접 그린 SVG. */
export default function Ornament({ type, size = 32, title, country }: { type: OrnamentType; size?: number; title?: string; country?: string }) {
  // 같은 나라면 같은 모양의 clipPath라 id가 겹쳐도 그림이 같습니다(서버 컴포넌트에서도 쓰도록 훅 없이).
  const clip = `orn-flag-${country ?? "XX"}`;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      {type === "flag" ? <FlagBall code={country} clip={clip} /> : renderShape(type)}
    </svg>
  );
}

/** 나라 국기 무늬 방울. 나라가 없으면 지구 색 */
function FlagBall({ code, clip }: { code?: string; clip: string }) {
  const c = countryOf(code) ?? countryOf("XX")!;
  return (
    <g>
      <rect x="16" y="4" width="8" height="6" rx="1.5" fill="#c9a24a" />
      <clipPath id={clip}>
        <circle cx="20" cy="23" r="13" />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <FlagFill country={c} x={7} y={10} w={26} h={26} />
      </g>
      <circle cx="20" cy="23" r="13" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="1" />
      <ellipse cx="15" cy="17" rx="3.5" ry="2.2" fill="#fff" opacity="0.45" transform="rotate(-30 15 17)" />
    </g>
  );
}

function Ball({ color, shine = "#fff", band }: { color: string; shine?: string; band?: string }) {
  return (
    <g>
      <rect x="16" y="4" width="8" height="6" rx="1.5" fill="#c9a24a" />
      <circle cx="20" cy="23" r="13" fill={color} />
      {band && <path d="M7.5 21 Q20 27 32.5 21 L32.8 24.5 Q20 30.5 7.2 24.5Z" fill={band} />}
      <ellipse cx="15" cy="17" rx="3.5" ry="2.2" fill={shine} opacity="0.55" transform="rotate(-30 15 17)" />
    </g>
  );
}

function renderShape(type: OrnamentType) {
  switch (type) {
    case "star":
      return (
        <path
          d="M20 3l4.9 10.4 11.4 1.4-8.4 7.8 2.2 11.3L20 28.3 9.9 33.9l2.2-11.3-8.4-7.8 11.4-1.4z"
          fill="#ffcf70"
          stroke="#e0a83a"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      );
    case "red":
      return <Ball color="#d64545" band="#ffcf70" />;
    case "gold":
      return <Ball color="#e7b448" band="#fff1c4" />;
    case "blue":
      return <Ball color="#4d72d8" band="#cfe0ff" />;
    case "cane":
      return (
        <g fill="none" strokeLinecap="round">
          <path d="M24 36 V14 a6 6 0 0 0 -12 0" stroke="#fff" strokeWidth="6" />
          <path d="M24 36 V14 a6 6 0 0 0 -12 0" stroke="#d64545" strokeWidth="6" strokeDasharray="3 4" />
        </g>
      );
    case "bell":
      return (
        <g>
          <path d="M20 6 C12 6 11 14 11 20 C11 25 8 27 7 29 H33 C32 27 29 25 29 20 C29 14 28 6 20 6Z" fill="#e7b448" />
          <circle cx="20" cy="31.5" r="3.2" fill="#b8862c" />
          <path d="M14 10 q6 -6 12 0" stroke="#2e7d57" strokeWidth="3" fill="none" />
          <circle cx="20" cy="7" r="2.5" fill="#d64545" />
        </g>
      );
    case "gift":
      return (
        <g>
          <rect x="7" y="15" width="26" height="20" rx="2" fill="#2e7d57" />
          <rect x="5" y="11" width="30" height="7" rx="2" fill="#3a9467" />
          <rect x="17.5" y="11" width="5" height="24" fill="#ffcf70" />
          <path d="M20 11 C14 3 9 7 13 10 M20 11 C26 3 31 7 27 10" stroke="#ffcf70" strokeWidth="3" fill="none" />
        </g>
      );
    case "snowman":
      return (
        <g>
          <circle cx="20" cy="27" r="9.5" fill="#f7f9ff" />
          <circle cx="20" cy="13.5" r="6.5" fill="#f7f9ff" />
          <rect x="13" y="5" width="14" height="3" rx="1" fill="#2b2f45" />
          <rect x="15.5" y="0" width="9" height="6" rx="1" fill="#2b2f45" />
          <circle cx="17.8" cy="12.5" r="1" fill="#2b2f45" />
          <circle cx="22.2" cy="12.5" r="1" fill="#2b2f45" />
          <path d="M20 14.5 l4 1.2 -4 1z" fill="#f08a3c" />
          <path d="M14 19.5 h12" stroke="#d64545" strokeWidth="3" strokeLinecap="round" />
          <circle cx="20" cy="25" r="1.1" fill="#2b2f45" />
          <circle cx="20" cy="29" r="1.1" fill="#2b2f45" />
        </g>
      );
    case "cookie":
      return (
        <g>
          <path
            d="M20 4 a6 6 0 0 1 4.6 9.8 L33 16 a3 3 0 0 1 -1 5.6 L26 21 l3 11 a3 3 0 0 1 -5.5 2 L20 28 l-3.5 6 a3 3 0 0 1 -5.5 -2 l3 -11 -6 .6 a3 3 0 0 1 -1 -5.6 L15.4 13.8 A6 6 0 0 1 20 4Z"
            fill="#c27b40"
          />
          <circle cx="18" cy="9.5" r="1" fill="#3b2418" />
          <circle cx="22" cy="9.5" r="1" fill="#3b2418" />
          <path d="M17.5 12 q2.5 2 5 0" stroke="#fff" strokeWidth="1" fill="none" />
          <circle cx="20" cy="18" r="1.3" fill="#d64545" />
          <circle cx="20" cy="22.5" r="1.3" fill="#2e7d57" />
          <path d="M9 18 h3 M28 18 h3" stroke="#fff" strokeWidth="1.2" />
        </g>
      );
    case "sock":
      return (
        <g>
          <path d="M13 4 H26 V22 L31 27 a5 5 0 0 1 -7 7 L14 25 a3 3 0 0 1 -1 -2Z" fill="#d64545" />
          <rect x="11.5" y="3" width="16" height="7" rx="2" fill="#f7f9ff" />
          <path d="M16 15 l3 3 3-3 M16 20 l3 3 3-3" stroke="#fff" strokeWidth="1.4" fill="none" />
        </g>
      );
    case "flake":
      return (
        <g stroke="#cfe6ff" strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M20 4 V36 M6.1 12 L33.9 28 M6.1 28 L33.9 12" />
          <path d="M16 7 l4 4 4-4 M16 33 l4-4 4 4 M7.6 17.5 l5.5 -1.5 -1.5-5.5 M32.4 22.5 l-5.5 1.5 1.5 5.5 M7.6 22.5 l5.5 1.5 -1.5 5.5 M32.4 17.5 l-5.5 -1.5 1.5 -5.5" />
        </g>
      );
    case "heart":
      return (
        <g>
          <path d="M20 35 C8 26 4 20 4 14 a8 8 0 0 1 16 -3 a8 8 0 0 1 16 3 C36 20 32 26 20 35Z" fill="#ff7aa8" />
          <ellipse cx="12" cy="13" rx="3" ry="2" fill="#fff" opacity="0.5" transform="rotate(-35 12 13)" />
        </g>
      );
  }
}
