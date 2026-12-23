import type { Country } from "@/lib/seoul/countries";

/** 국기를 단순한 색 무늬로 채웁니다(실제 국기의 세부 문양은 생략). */
export default function FlagFill({ country, x, y, w, h }: { country: Country; x: number; y: number; w: number; h: number }) {
  const c = country.colors;
  switch (country.pattern) {
    case "h":
      return (
        <>
          {c.map((col, i) => (
            <rect key={i} x={x} y={y + (h / c.length) * i} width={w} height={h / c.length + 0.3} fill={col} />
          ))}
        </>
      );
    case "v":
      return (
        <>
          {c.map((col, i) => (
            <rect key={i} x={x + (w / c.length) * i} y={y} width={w / c.length + 0.3} height={h} fill={col} />
          ))}
        </>
      );
    case "disc":
      return (
        <>
          <rect x={x} y={y} width={w} height={h} fill={c[0]} />
          <circle cx={x + w / 2} cy={y + h / 2} r={h * 0.22} fill={c[1]} />
        </>
      );
    case "taegeuk":
      return (
        <>
          <rect x={x} y={y} width={w} height={h} fill={c[0]} />
          <path d={`M${x + w / 2 - h * 0.22} ${y + h / 2} a${h * 0.22} ${h * 0.22} 0 0 1 ${h * 0.44} 0Z`} fill={c[1]} />
          <path d={`M${x + w / 2 - h * 0.22} ${y + h / 2} a${h * 0.22} ${h * 0.22} 0 0 0 ${h * 0.44} 0Z`} fill={c[2]} />
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => (
            <rect key={i} x={x + w / 2 + sx * w * 0.36 - 1.2} y={y + h / 2 + sy * h * 0.3 - 2} width={2.4} height={4} fill="#000" transform={`rotate(${sx * sy * 35} ${x + w / 2 + sx * w * 0.36} ${y + h / 2 + sy * h * 0.3})`} />
          ))}
        </>
      );
    case "nordic":
      return (
        <>
          <rect x={x} y={y} width={w} height={h} fill={c[0]} />
          <rect x={x} y={y + h * 0.42} width={w} height={h * 0.16} fill={c[1]} />
          <rect x={x + w * 0.32} y={y} width={w * 0.14} height={h} fill={c[1]} />
        </>
      );
    case "cross":
      return (
        <>
          <rect x={x} y={y} width={w} height={h} fill={c[0]} />
          <path d={`M${x} ${y}L${x + w} ${y + h}M${x + w} ${y}L${x} ${y + h}`} stroke="#ffffff" strokeWidth={h * 0.14} />
          <rect x={x} y={y + h * 0.4} width={w} height={h * 0.2} fill="#ffffff" />
          <rect x={x + w * 0.4} y={y} width={w * 0.2} height={h} fill="#ffffff" />
          <rect x={x} y={y + h * 0.44} width={w} height={h * 0.12} fill={c[1]} />
          <rect x={x + w * 0.44} y={y} width={w * 0.12} height={h} fill={c[1]} />
        </>
      );
    case "canton":
      return (
        <>
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={i} x={x} y={y + (h / 6) * i} width={w} height={h / 6 + 0.3} fill={i % 2 ? c[1] : c[0]} />
          ))}
          <rect x={x} y={y} width={w * 0.5} height={h * 0.5} fill={c[2]} />
        </>
      );
    case "star":
      return (
        <>
          <rect x={x} y={y} width={w} height={h} fill={c[0]} />
          <path
            transform={`translate(${x + w / 2} ${y + h / 2}) scale(${h / 40})`}
            d="M0 -10l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L0 4.8l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"
            fill={c[1]}
          />
        </>
      );
  }
}
