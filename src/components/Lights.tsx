/** 화면 위쪽에 걸린 전구 줄. */
const COLORS = ["#ffcf70", "#e8605c", "#7fd1a7", "#8fb6ff", "#ffcf70", "#ff9fc4"];

export default function Lights({ count = 11 }: { count?: number }) {
  return (
    <div aria-hidden className="pointer-events-none relative h-10 w-full overflow-hidden">
      <svg viewBox="0 0 400 40" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
        <path d="M0 6 Q100 34 200 10 T400 8" stroke="#2b3b2f" strokeWidth="2" fill="none" />
      </svg>
      <div className="absolute inset-0 flex justify-between px-3">
        {Array.from({ length: count }, (_, i) => {
          const t = i / (count - 1);
          // 대략 곡선을 따라가는 높이
          const y = 6 + Math.sin(t * Math.PI * 2) * 8 + 8;
          return (
            <span
              key={i}
              className="bulb block h-3 w-2 rounded-full"
              style={{
                marginTop: y,
                background: COLORS[i % COLORS.length],
                color: COLORS[i % COLORS.length],
                animationDelay: `${(i % 4) * 0.5}s`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
