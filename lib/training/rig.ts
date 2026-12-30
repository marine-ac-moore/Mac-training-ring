/**
 * Training rig orchestrator: mounts the three section controllers into the
 * static markup, runs the simulation loop, routes tabs, and swaps units.
 */
import { track } from "../tech-identity";
import { createRefSection, type RefSection } from "./rig-ref";
import { createElecSection, type ElecSection } from "./rig-elec";
import { createCwahSection, type CwahSection } from "./rig-cwah";
import { renderProgress, saveResult, type LogEntry, type SectionCtx } from "./rig-progress";
import { scopedQuery } from "./rig-ui";
import type { UnitModel, VoltageSpec } from "./types";

export interface RigHandle {
  setUnit(unit: UnitModel, v: VoltageSpec): void;
  destroy(): void;
}

export interface RigOptions {
  root: HTMLElement;
  unit: UnitModel;
  voltage: VoltageSpec;
  techName: () => string;
}

type Tab = "refrigeration" | "electrical" | "water" | "progress";
const TABS: Tab[] = ["refrigeration", "electrical", "water", "progress"];

export function mountRig(opts: RigOptions): RigHandle {
  const $ = scopedQuery(opts.root);
  let unit = opts.unit;
  const wanted = new URLSearchParams(window.location.search).get("tab");
  let cur: Tab = TABS.find((t) => t === wanted) ?? (unit.kind === "cwah" ? "water" : "refrigeration");
  let alive = true;

  const ctx: SectionCtx = {
    $,
    techName: opts.techName,
    unitLabel: () => `${unit.brand} ${unit.model}`,
    log: (sim, fault, ok, strikes) => {
      const entry: LogEntry = { tech: opts.techName().trim() || "Unnamed", sim, unit: `${unit.brand} ${unit.model}`, fault, ok, strikes, at: Date.now() };
      track("service-call", `${sim} · ${entry.unit} · ${fault} · ${ok ? "correct" : "missed"}${strikes ? ` · ${strikes} strike${strikes === 1 ? "" : "s"}` : ""}`);
      void saveResult(entry).then(() => { if (cur === "progress") void renderProgress($); });
    },
  };

  const ref: RefSection = createRefSection(ctx);
  const elec: ElecSection = createElecSection(ctx);
  const cwah: CwahSection = createCwahSection(ctx);

  function tabAllowed(t: Tab): boolean {
    if (t === "water") return unit.kind === "cwah";
    if (t === "refrigeration") return unit.kind !== "cwah";
    if (t === "electrical") return unit.kind !== "cwah" && unit.voltages.some((v) => v.hz !== 0);
    return true;
  }

  function route(t: Tab): void {
    cur = tabAllowed(t) ? t : unit.kind === "cwah" ? "water" : "refrigeration";
    for (const tab of TABS) {
      $(`#view-${tab}`).hidden = tab !== cur;
      const b = $(`.tabs button[data-tab="${tab}"]`);
      b.setAttribute("aria-current", tab === cur ? "page" : "false");
      b.hidden = !tabAllowed(tab);
    }
    if (cur === "progress") void renderProgress($);
    if (cur === "refrigeration") ref.onShow();
    if (cur === "electrical") elec.onShow();
  }

  const onTabClick = (e: Event): void => {
    const b = (e.target as HTMLElement).closest("button[data-tab]") as HTMLButtonElement | null;
    if (b) route(b.dataset.tab as Tab);
  };
  $(".tabs").addEventListener("click", onTabClick);

  function setUnit(u: UnitModel, v: VoltageSpec): void {
    unit = u;
    if (u.kind === "cwah") cwah.setUnit(u);
    else {
      ref.setUnit(u, v);
      if (v.hz !== 0) elec.setUnit(u, v);
    }
    route(cur);
  }

  setUnit(opts.unit, opts.voltage);

  let lastT = performance.now();
  let raf = 0;
  function loop(now: number): void {
    if (!alive) return;
    const dt = Math.min(0.1, (now - lastT) / 1000);
    lastT = now;
    if (unit.kind === "cwah") {
      let sim = dt * cwah.speed;
      while (sim > 0) { const h = Math.min(sim, 1); cwah.step(h); sim -= h; }
      if (cur === "water") cwah.render(dt);
    } else {
      let sim = dt * ref.speed;
      while (sim > 0) { const h = Math.min(sim, 1); ref.step(h); sim -= h; }
      if (tabAllowed("electrical")) {
        sim = dt * elec.speed;
        while (sim > 0) { const h = Math.min(sim, 0.5); elec.step(h); sim -= h; }
      }
      if (cur === "refrigeration") ref.render(dt);
      else if (cur === "electrical") elec.render(dt);
    }
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return {
    setUnit,
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      opts.root.querySelector(".tabs")?.removeEventListener("click", onTabClick);
    },
  };
}
