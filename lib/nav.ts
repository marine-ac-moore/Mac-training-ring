/** Shared site navigation — used by the top bar and the menu dropdown. */
export interface NavLink {
  href: string;
  label: string;
}

export const NAV_LINKS: readonly NavLink[] = [
  { href: "/assistant", label: "Ask AI" },
  { href: "/", label: "Home" },
  { href: "/safety", label: "Safety" },
  { href: "/troubleshooting", label: "Troubleshooting" },
  { href: "/fault-codes", label: "Fault Codes" },
  { href: "/tech", label: "Tech Portal" },
  { href: "/tech/inventory", label: "Inventory" },
  { href: "/tech/photos", label: "Boat Photos" },
  { href: "/tech/assistant", label: "Tech Assistant" },
  { href: "/tech/training", label: "Training Rig" },
  { href: "/tech/apprentice", label: "Apprentice Program" },
  { href: "/tech/epa608", label: "EPA 608" },
];
