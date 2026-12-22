/** Browser-side tech identity: one name per device, set at the shop-rules gate, read by every tool. Also the usage tracker. */
import { normalizeTech } from "./tech-name";

export const TECH_KEY = "macm_tech_name";
const EVENT = "macm-tech-change";
const ACTIVITY_API = "/api/tech/activity";

export function getTech(): string {
  try {
    const raw = localStorage.getItem(TECH_KEY) ?? "";
    // Older builds stored the name JSON-encoded; accept both.
    const plain = raw.startsWith('"') ? (JSON.parse(raw) as string) : raw;
    return normalizeTech(plain);
  } catch {
    return "";
  }
}

export function setTech(name: string): string {
  const clean = normalizeTech(name);
  try {
    localStorage.setItem(TECH_KEY, clean);
  } catch {
    /* private window: lives in memory only */
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
  return clean;
}

export function subscribeTech(fn: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENT, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener("storage", fn);
  };
}

/** Record what a tech did. Fire-and-forget; never throws, never blocks the page. */
export function track(event: string, detail?: string): void {
  if (typeof window === "undefined") return;
  const tech = getTech();
  if (!tech) return;
  const body = JSON.stringify({ tech, event, path: window.location.pathname, detail: detail?.slice(0, 200) ?? "", at: Date.now() });
  try {
    void fetch(ACTIVITY_API, { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {});
  } catch {
    /* offline: the visit is just not logged */
  }
}
