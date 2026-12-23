import { ImageResponse } from "next/og";

/**
 * OG 미리보기 이미지. 한글 웹폰트를 번들하지 않기 위해 이미지 안 글자는 라틴 문자만 씁니다.
 * (받는 사람 이름 등 한글 정보는 og:title / og:description 으로 전달)
 */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

export type OgVariant = "home" | "card" | "tree" | "letter" | "wish" | "seoul" | "badge" | "type" | "lantern";

const CAPTION: Record<OgVariant, string> = {
  home: "Christmas cards & trees, shared by link",
  card: "A Christmas card has arrived",
  tree: "Hang an ornament on my tree",
  letter: "A sealed letter for Christmas morning",
  wish: "Make a Christmas wish",
  seoul: "Your First Christmas in Seoul",
  badge: "A Seoul Christmas badge",
  type: "What's your Seoul Christmas type?",
  lantern: "A New Year wish lantern",
};

function Tower() {
  return (
    <svg width="440" height="380" viewBox="0 0 220 190">
      <path d="M0 190 V120 Q50 86 100 104 Q130 70 160 98 Q190 90 220 110 V190Z" fill="#1c2558" />
      <rect x="126" y="40" width="8" height="66" fill="#e9ecfb" />
      <rect x="112" y="58" width="36" height="12" rx="3" fill="#e9ecfb" />
      <rect x="116" y="61" width="28" height="4" fill="#ffcf70" />
      <rect x="128.5" y="16" width="3" height="26" fill="#e9ecfb" />
      <rect x="0" y="160" width="220" height="30" fill="#0a1736" />
      <path d="M0 166 Q110 140 220 166" fill="none" stroke="#8fb6ff" strokeWidth="3" />
      <circle cx="40" cy="160" r="3" fill="#ffcf70" />
      <circle cx="80" cy="153" r="3" fill="#ff8fb1" />
      <circle cx="120" cy="151" r="3" fill="#7fe0a8" />
      <circle cx="160" cy="154" r="3" fill="#8fb6ff" />
      <circle cx="195" cy="161" r="3" fill="#ffcf70" />
    </svg>
  );
}

function Stars() {
  const stars = Array.from({ length: 40 }, (_, i) => ({
    x: (i * 137) % 1200,
    y: (i * 71) % 330,
    r: 2 + (i % 3),
  }));
  return (
    <>
      {stars.map((s, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: s.x,
            top: s.y,
            width: s.r,
            height: s.r,
            borderRadius: 9999,
            background: "#fff6d8",
            opacity: 0.4 + (i % 4) * 0.15,
          }}
        />
      ))}
    </>
  );
}

function Envelope() {
  return (
    <svg width="420" height="290" viewBox="0 0 420 290">
      <rect x="0" y="0" width="420" height="290" rx="18" fill="#dcc59d" />
      <rect x="40" y="-60" width="340" height="220" rx="10" fill="#c9532f" />
      <path d="M0 95 L210 200 L420 95 L420 290 L0 290 Z" fill="#f2e2c3" />
      <path d="M0 0 L420 0 L210 175 Z" fill="#e2cba4" />
      <circle cx="210" cy="170" r="34" fill="#c23a3a" />
      <path d="M210 145v50M188 158l44 24M188 182l44-24" stroke="#ffd9d3" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

function Tree() {
  return (
    <svg width="320" height="380" viewBox="0 0 300 360">
      <path d="M150 30 L230 140 H195 L255 230 H215 L280 320 H20 L85 230 H45 L105 140 H70 Z" fill="#2e7d57" />
      <rect x="132" y="320" width="36" height="34" fill="#6b4329" />
      <path d="M150 6 l9 19 21 2-16 14 5 21-19-11-19 11 5-21-16-14 21-2z" fill="#ffcf70" />
      <circle cx="120" cy="150" r="12" fill="#e8605c" />
      <circle cx="185" cy="190" r="12" fill="#ffcf70" />
      <circle cx="100" cy="250" r="12" fill="#8fb6ff" />
      <circle cx="200" cy="270" r="12" fill="#e8605c" />
      <circle cx="150" cy="230" r="12" fill="#fff6e5" />
    </svg>
  );
}

function House() {
  return (
    <svg width="420" height="300" viewBox="0 0 320 200">
      <path d="M0 170 Q80 150 160 162 T320 158 V200 H0Z" fill="#eef3ff" />
      <rect x="96" y="96" width="128" height="74" rx="4" fill="#8b3a3a" />
      <path d="M84 100 L160 52 L236 100 Z" fill="#3a2a4a" />
      <path d="M80 102 Q120 92 160 54 Q200 92 240 102 Q232 110 160 100 Q88 110 80 102Z" fill="#f4f7ff" />
      <rect x="108" y="112" width="30" height="26" rx="3" fill="#ffcf70" />
      <rect x="182" y="112" width="30" height="26" rx="3" fill="#ffcf70" />
      <rect x="147" y="122" width="26" height="48" rx="12" fill="#2b1f2f" />
      <rect x="246" y="128" width="20" height="30" rx="8" fill="#d64545" />
    </svg>
  );
}

export function renderOg(variant: OgVariant) {
  const seoul = variant === "seoul" || variant === "badge" || variant === "type" || variant === "lantern";
  const art = variant === "card" || variant === "letter" ? <Envelope /> : variant === "tree" ? <Tree /> : seoul ? <Tower /> : <House />;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "linear-gradient(180deg, #1d2a55 0%, #0b1229 70%, #070b1d 100%)",
          color: "#fff6e5",
          fontFamily: "sans-serif",
        }}
      >
        <Stars />
        <div
          style={{
            position: "absolute",
            right: 90,
            top: 60,
            width: 90,
            height: 90,
            borderRadius: 9999,
            background: "#ffeec0",
            boxShadow: "0 0 80px 30px rgba(255,233,176,0.25)",
          }}
        />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", paddingLeft: 80, width: 640 }}>
          <div style={{ fontSize: 30, color: "#ffcf70", letterSpacing: 4 }}>{seoul ? "SNOWFLAKE POST · SEOUL" : "SNOWFLAKE POST"}</div>
          <div style={{ fontSize: 92, fontWeight: 700, lineHeight: 1.05, marginTop: 18 }}>Merry</div>
          <div style={{ fontSize: 92, fontWeight: 700, lineHeight: 1.05 }}>Christmas</div>
          <div style={{ fontSize: 34, marginTop: 28, color: "rgba(255,246,229,0.8)" }}>{CAPTION[variant]}</div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", flex: 1, paddingBottom: 70 }}>
          {art}
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
