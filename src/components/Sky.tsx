/** 밤하늘 별과 달. 장식용. */
function rand(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export default function Sky() {
  const stars = Array.from({ length: 36 }, (_, i) => ({
    x: rand(i + 1) * 100,
    y: rand(i + 50) * 45,
    r: 0.6 + rand(i + 99) * 1.2,
    d: rand(i + 7) * 3,
  }));
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[60vh]">
      <svg className="h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 60">
        {stars.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={s.r * 0.18}
            fill="#fff8dd"
            className="twinkle"
            style={{ animationDelay: `${s.d}s` }}
          />
        ))}
      </svg>
      <div
        className="absolute right-[12%] top-10 h-14 w-14 rounded-full"
        style={{
          background: "radial-gradient(circle at 35% 35%, #fffbe9 0%, #ffe9b0 55%, #f3cf7a 100%)",
          boxShadow: "0 0 40px 12px rgba(255, 233, 176, 0.25)",
        }}
      />
    </div>
  );
}
