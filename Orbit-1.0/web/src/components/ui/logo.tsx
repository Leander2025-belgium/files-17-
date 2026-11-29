export function OrbitMark({ className = "h-7 w-7", animated = false }: { className?: string; animated?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <g className={animated ? "origin-center animate-orbit-slow" : undefined} style={{ transformBox: "fill-box" }}>
        <ellipse cx="32" cy="32" rx="27" ry="11" fill="none" stroke="#2E7BFF" strokeWidth="4.5" transform="rotate(-24 32 32)" />
        <circle cx="54.5" cy="22" r="3.6" fill="#2E7BFF" />
      </g>
      <circle cx="32" cy="32" r="9" fill="currentColor" />
    </svg>
  );
}

export function OrbitLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <OrbitMark className="h-7 w-7" />
      <span className="type-display text-[19px] tracking-tight">Orbit</span>
    </span>
  );
}
