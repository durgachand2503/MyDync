export function WaterFillBackground({ pct }: { pct: number }) {
  const clamped = Math.max(0, Math.min(100, pct));
  if (clamped <= 0) return null;

  const isFull = clamped >= 100;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-0 overflow-hidden transition-all duration-700 ease-out"
      style={{
        height: `${clamped}%`,
        borderRadius: isFull ? 'inherit' : undefined,
        background: isFull
          ? 'linear-gradient(180deg, rgba(34, 211, 238, 0.34) 0%, rgba(14, 165, 233, 0.38) 55%, rgba(2, 132, 199, 0.42) 100%)'
          : 'linear-gradient(180deg, rgba(34, 211, 238, 0.22) 0%, rgba(14, 165, 233, 0.28) 100%)',
      }}
    >
      {/* Primary surface wave (sits slightly below top edge when 100% full so ripple stays visible!) */}
      <svg
        className="animate-wave absolute left-0 h-5 w-[200%] text-cyan-300/35"
        style={{ top: isFull ? '-2px' : '-14px' }}
        viewBox="0 0 1200 40"
        preserveAspectRatio="none"
      >
        <path
          fill="currentColor"
          d="M0,20 C150,4 300,36 450,20 C600,4 750,36 900,20 C1050,4 1150,36 1200,20 L1200,40 L0,40 Z"
        />
      </svg>

      {/* Secondary slower counter-drifting wave for liquid depth */}
      <svg
        className="animate-wave-reverse absolute left-0 h-5 w-[200%] text-sky-400/25"
        style={{ top: isFull ? '4px' : '-10px' }}
        viewBox="0 0 1200 40"
        preserveAspectRatio="none"
      >
        <path
          fill="currentColor"
          d="M0,22 C150,38 300,6 450,22 C600,38 750,6 900,22 C1050,38 1150,6 1200,22 L1200,40 L0,40 Z"
        />
      </svg>

      {/* Subtle shimmering top highlight when full */}
      {isFull && (
        <div className="animate-water-shimmer absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent" />
      )}

      {/* Gentle rising bubbles when >= 40% (extra lively at 100% full!) */}
      {clamped >= 40 && (
        <>
          <span
            className="animate-bubble absolute bottom-0 left-[14%] h-2 w-2 rounded-full bg-cyan-200/45"
            style={{ animationDelay: '0s', animationDuration: '5.5s' }}
          />
          <span
            className="animate-bubble absolute bottom-0 left-[38%] h-1.5 w-1.5 rounded-full bg-white/40"
            style={{ animationDelay: '1.6s', animationDuration: '6.8s' }}
          />
          <span
            className="animate-bubble absolute bottom-0 left-[64%] h-2.5 w-2.5 rounded-full bg-cyan-100/35"
            style={{ animationDelay: '0.8s', animationDuration: '7.4s' }}
          />
          {isFull && (
            <>
              <span
                className="animate-bubble absolute bottom-0 left-[26%] h-1.5 w-1.5 rounded-full bg-sky-100/45"
                style={{ animationDelay: '2.4s', animationDuration: '6s' }}
              />
              <span
                className="animate-bubble absolute bottom-0 left-[82%] h-2 w-2 rounded-full bg-white/35"
                style={{ animationDelay: '1.1s', animationDuration: '5.8s' }}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
