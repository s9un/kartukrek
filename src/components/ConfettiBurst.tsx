const CONFETTI_COLORS = ['#fde047', '#38bdf8', '#f472b6', '#34d399', '#fb923c', '#e879f9'];

export function ConfettiBurst() {
  const pieces = Array.from({ length: 30 }, (_, i) => ({
    left: `${(i * 3.4 + (i % 5) * 1.1) % 100}%`,
    delay: `${(i % 7) * 0.08}s`,
    duration: `${1.9 + (i % 5) * 0.25}s`,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    size: i % 3 === 0 ? 10 : 7,
  }));

  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden">
      {pieces.map((p, idx) => (
        <span
          key={idx}
          className="animate-confetti-fall absolute top-0 rounded-xs"
          style={{
            left: p.left,
            width: p.size,
            height: p.size * 1.4,
            backgroundColor: p.color,
            animationDelay: p.delay,
            animationDuration: p.duration,
          }}
        />
      ))}
    </div>
  );
}
