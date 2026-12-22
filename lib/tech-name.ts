/** One spelling per tech: trims, collapses spaces and title-cases, so "BRANDON", "brandon" and " Brandon " are the same person. */
export function normalizeTech(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((w) => w.split(/([-'])/).map((p) => (p === "-" || p === "'" ? p : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())).join(""))
    .join(" ");
}
