import type { Likelihood } from "@/lib/knowledge";

const STYLES: Record<Likelihood, { label: string; className: string }> = {
  common: {
    label: "Most common",
    className: "bg-coral/12 text-coral border-coral/25",
  },
  occasional: {
    label: "Sometimes",
    className: "bg-signal/15 text-signal-deep border-signal/30",
  },
  rare: {
    label: "Less common",
    className: "bg-aqua/10 text-aqua border-aqua/25",
  },
};

interface LikelihoodBadgeProps {
  likelihood: Likelihood;
}

export function LikelihoodBadge({
  likelihood,
}: LikelihoodBadgeProps): React.ReactElement {
  const { label, className } = STYLES[likelihood];
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${className}`}
    >
      {label}
    </span>
  );
}
