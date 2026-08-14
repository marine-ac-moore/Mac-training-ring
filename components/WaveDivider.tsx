interface WaveDividerProps {
  flip?: boolean;
  className?: string;
}

/** A soft layered wave to separate sections — pure decoration. */
export function WaveDivider({
  flip = false,
  className = "",
}: WaveDividerProps): React.ReactElement {
  return (
    <div
      aria-hidden
      className={`pointer-events-none relative h-16 w-full overflow-hidden sm:h-24 ${className}`}
      style={flip ? { transform: "scaleY(-1)" } : undefined}
    >
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <linearGradient id="wave-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="oklch(66% 0.13 228)" stopOpacity="0.35" />
            <stop offset="50%" stopColor="oklch(82% 0.12 200)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="oklch(66% 0.13 228)" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        <path
          d="M0,40 C240,90 480,0 720,40 C960,80 1200,10 1440,50 L1440,120 L0,120 Z"
          fill="var(--wave-fill)"
        />
        <path
          d="M0,60 C240,20 480,100 720,60 C960,20 1200,100 1440,55 L1440,120 L0,120 Z"
          fill="url(#wave-grad)"
        />
      </svg>
    </div>
  );
}
