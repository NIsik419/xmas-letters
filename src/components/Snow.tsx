/** 서버에서 고정 시드로 눈송이 위치를 만들어 하이드레이션 불일치가 없도록 합니다. */
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export default function Snow({ count = 42 }: { count?: number }) {
  const flakes = Array.from({ length: count }, (_, i) => {
    const size = 2 + rand(i + 1) * 4;
    return {
      left: `${(rand(i + 100) * 100).toFixed(2)}%`,
      size,
      duration: 9 + rand(i + 200) * 12,
      delay: -rand(i + 300) * 20,
      drift: `${Math.round((rand(i + 400) - 0.5) * 60)}px`,
      opacity: 0.4 + rand(i + 500) * 0.5,
    };
  });
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {flakes.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            ["--drift" as string]: f.drift,
            filter: f.size > 4.5 ? "blur(0.5px)" : undefined,
          }}
        />
      ))}
    </div>
  );
}
