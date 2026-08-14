interface IconProps {
  className?: string;
}

/** Category glyphs — simple, line-based, marine-flavored. */
export const CategoryIcon: Record<string, (p: IconProps) => React.ReactElement> =
  {
    "not-cooling": ({ className }) => (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
        <path
          d="M12 2v20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M3.5 7l17 10M3.5 7l1 4M3.5 7l4-1M20.5 17l-4 1M20.5 17l-1-4M20.5 7l-17 10M20.5 7l-1 4M20.5 7l-4-1M3.5 17l4 1M3.5 17l1-4"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    "water-flow": ({ className }) => (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
        <path
          d="M2 8c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6-1M2 13c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6-1M2 18c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6-1"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
    "water-intrusion": ({ className }) => (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
        <path
          d="M12 3c3.5 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-11Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    ),
    "controls-power": ({ className }) => (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
        <path
          d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    ),
    pump: ({ className }) => (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M12 12 16 8M12 12l-4 4M12 12 8 8M12 12l4 4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
    noise: ({ className }) => (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
        <path
          d="M4 9v6h4l5 4V5L8 9H4Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M17 9a4 4 0 0 1 0 6M20 6a8 8 0 0 1 0 12"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  };

export function SearchIcon({ className }: IconProps): React.ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="m20 20-3.2-3.2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AnchorMark({ className }: IconProps): React.ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle cx="12" cy="5" r="2.4" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M12 7.4V21M6 12H4c0 5 4 8 8 8s8-3 8-8h-2M8.5 10.5 12 14l3.5-3.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
