/** Small DOM helpers shared by the training-rig section controllers. */

export type Q = <T extends Element = HTMLElement>(sel: string) => T;

export function scopedQuery(root: HTMLElement): Q {
  return <T extends Element = HTMLElement>(sel: string): T => {
    const el = root.querySelector<T>(sel);
    if (!el) throw new Error(`training rig: missing element ${sel}`);
    return el;
  };
}

/** Reset a bound params object IN PLACE so controls, presets and the sim keep sharing one object. */
export function resetInto<T extends object>(target: T, ...sources: Partial<T>[]): T {
  const t = target as Record<string, unknown>;
  for (const k of Object.keys(t)) delete t[k];
  for (const s of sources) Object.assign(t, s);
  return target;
}

export const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
export const f0 = (v: number): string => Math.round(v).toString();
export const f1 = (v: number): string => (Math.round(v * 10) / 10).toFixed(1);
export const f2 = (v: number): string => (Math.round(v * 100) / 100).toFixed(2);

export function esc(s: string): string {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
}

export function shuffle<T>(a: readonly T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export const store = {
  get<T>(k: string, d: T): T {
    try {
      const v = localStorage.getItem(k);
      return v ? (JSON.parse(v) as T) : d;
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown): void {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* private mode / quota: the rig still works without memory */
    }
  },
};

/* ---------- controls ---------- */

export type ControlDef =
  | { id: string; type: "range"; label: string; min: number; max: number; step: number; unit: string }
  | { id: string; type: "toggle"; label: string; disabled?: () => boolean }
  | { id: string; type: "seg"; label: string; opts: [string, string][]; disabled?: () => boolean };

export interface ControlGroup {
  name: string;
  items: ControlDef[];
}

type Bag = Record<string, unknown>;

function rangeControl(w: HTMLElement, d: Extract<ControlDef, { type: "range" }>, id: string, obj: Bag, onChange?: (id: string) => void): () => void {
  w.innerHTML = `<label for="${id}"><span>${d.label}</span><output id="${id}-o"></output></label><input type="range" id="${id}" min="${d.min}" max="${d.max}" step="${d.step}">`;
  const inp = w.querySelector("input") as HTMLInputElement;
  const out = w.querySelector("output") as HTMLOutputElement;
  const sync = (): void => {
    inp.value = String(obj[d.id]);
    out.textContent = `${obj[d.id]}${d.unit}`;
  };
  inp.addEventListener("input", () => {
    obj[d.id] = +inp.value;
    out.textContent = `${obj[d.id]}${d.unit}`;
    onChange?.(d.id);
  });
  return sync;
}

function toggleControl(w: HTMLElement, d: Extract<ControlDef, { type: "toggle" }>, id: string, obj: Bag, onChange?: (id: string) => void): () => void {
  w.innerHTML = `<span id="${id}-l">${d.label}</span><button type="button" class="sw" role="switch" id="${id}" aria-labelledby="${id}-l"></button>`;
  const b = w.querySelector("button") as HTMLButtonElement;
  const sync = (): void => {
    b.setAttribute("aria-checked", obj[d.id] ? "true" : "false");
    w.style.opacity = d.disabled?.() ? ".45" : "1";
  };
  b.addEventListener("click", () => {
    if (d.disabled?.()) return;
    obj[d.id] = !obj[d.id];
    sync();
    onChange?.(d.id);
  });
  return sync;
}

function segControl(w: HTMLElement, d: Extract<ControlDef, { type: "seg" }>, obj: Bag, onChange?: (id: string) => void): () => void {
  w.innerHTML = `<span>${d.label}</span><div class="seg" role="group" aria-label="${d.label}">${d.opts.map((o) => `<button type="button" data-v="${o[0]}">${o[1]}</button>`).join("")}</div>`;
  const bs = [...w.querySelectorAll("button")];
  const sync = (): void => {
    bs.forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === String(obj[d.id]) ? "true" : "false"));
    w.style.opacity = d.disabled?.() ? ".45" : "1";
  };
  bs.forEach((b) =>
    b.addEventListener("click", () => {
      if (d.disabled?.()) return;
      obj[d.id] = b.dataset.v;
      sync();
      onChange?.(d.id);
    }),
  );
  return sync;
}

/** Render control groups into a container bound to `obj`; returns a sync() that pushes obj → UI. */
export function buildControls(container: HTMLElement, groups: ControlGroup[], obj: Bag, prefix: string, onChange?: (id: string) => void): () => void {
  container.innerHTML = "";
  const syncs: (() => void)[] = [];
  for (const g of groups) {
    const gd = document.createElement("div");
    gd.className = "group";
    gd.innerHTML = g.name ? `<h4>${g.name}</h4>` : "";
    for (const d of g.items) {
      const id = prefix + d.id;
      const w = document.createElement("div");
      w.className = `ctl ctl-${d.type}`;
      const sync = d.type === "range" ? rangeControl(w, d, id, obj, onChange) : d.type === "toggle" ? toggleControl(w, d, id, obj, onChange) : segControl(w, d, obj, onChange);
      syncs.push(sync);
      sync();
      gd.appendChild(w);
    }
    container.appendChild(gd);
  }
  return () => syncs.forEach((s) => s());
}

export function segBind(el: HTMLElement, cb: (v: string) => void): void {
  const bs = [...el.querySelectorAll("button")];
  bs.forEach((b) =>
    b.addEventListener("click", () => {
      bs.forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      cb(b.dataset.s ?? b.dataset.m ?? "");
    }),
  );
}

export function setSeg(el: HTMLElement, v: string): void {
  el.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", (b.dataset.s ?? b.dataset.m) === v ? "true" : "false"));
}

export type Preset = [string, Bag];

/** Preset chips: first preset is "Normal" (resets to defaults except `keep` keys). Returns an updater for the pressed state. */
export function bindPresets(el: HTMLElement, presets: Preset[], obj: Bag, defs: Bag, keep: string[], after: () => void): () => void {
  el.innerHTML = presets.map((p, i) => `<button type="button" class="chip" data-i="${i}" aria-pressed="false">${p[0]}</button>`).join("");
  const isNormal = (): boolean => Object.keys(defs).every((k) => keep.includes(k) || obj[k] === defs[k]);
  const upd = (): void =>
    [...el.children].forEach((b, i) => {
      const set = presets[i][1];
      const on = i === 0 ? isNormal() : Object.entries(set).every(([k, v]) => obj[k] === v);
      const v = on ? "true" : "false";
      if (b.getAttribute("aria-pressed") !== v) b.setAttribute("aria-pressed", v);
    });
  // One handler per container: setUnit rebinds the chips, and a second addEventListener would fire
  // the old handler too (toggle on, then straight back off).
  el.onclick = (e) => {
    const b = (e.target as HTMLElement).closest("button");
    if (!b) return;
    const i = +(b.dataset.i ?? 0);
    const set = presets[i][1];
    if (i === 0) Object.keys(defs).forEach((k) => { if (!keep.includes(k)) obj[k] = defs[k]; });
    else if (b.getAttribute("aria-pressed") === "true") Object.keys(set).forEach((k) => { obj[k] = defs[k]; });
    else Object.assign(obj, set);
    after();
    upd();
  };
  upd();
  return upd;
}

/* ---------- gauge ---------- */

export interface GaugeOpts { max: number; label: string; color: string; band: [number, number]; ref: string }

function arcPath(r: number, a0: number, a1: number): string {
  const p = (a: number): [number, number] => [100 + r * Math.cos((a * Math.PI) / 180), 100 + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
}

export function makeGauge(el: HTMLElement, o: GaugeOpts, satT: (p: number) => number): (p: number) => void {
  let t = "";
  for (let i = 0; i <= 50; i++) {
    const a = ((135 + (270 * i) / 50) * Math.PI) / 180, maj = i % 5 === 0, r1 = maj ? 70 : 75;
    t += `<line class="${maj ? "tk-maj" : "tk"}" x1="${100 + r1 * Math.cos(a)}" y1="${100 + r1 * Math.sin(a)}" x2="${100 + 81 * Math.cos(a)}" y2="${100 + 81 * Math.sin(a)}"/>`;
    if (maj) t += `<text class="tk-l" x="${100 + 58 * Math.cos(a)}" y="${100 + 58 * Math.sin(a) + 4}">${Math.round((o.max * i) / 50)}</text>`;
  }
  const a0 = 135 + (270 * o.band[0]) / o.max, a1 = 135 + (270 * o.band[1]) / o.max;
  el.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true"><circle class="bezel" cx="100" cy="100" r="96"/><circle class="face" cx="100" cy="100" r="89"/><path class="band" d="${arcPath(84, a0, a1)}" stroke="var(--crit)"/>${t}<text class="g-name" x="100" y="146">${o.label}</text><text class="tk-l" x="100" y="160">psig · ${o.ref}</text><g class="needle" style="--c:var(${o.color});transform-origin:100px 100px"><line x1="100" y1="112" x2="100" y2="26"/><circle cx="100" cy="100" r="7"/></g></svg><figcaption><b>—</b><span>—</span></figcaption>`;
  const nd = el.querySelector(".needle") as HTMLElement;
  const b = el.querySelector("figcaption b") as HTMLElement;
  const s = el.querySelector("figcaption span") as HTMLElement;
  return (p: number) => {
    const v = clamp(p, 0, o.max);
    nd.style.transform = `rotate(${135 + (270 * v) / o.max + 90}deg)`;
    b.textContent = `${f0(p)} psig`;
    s.textContent = `${f0(satT(p))}°F saturation`;
  };
}

/* ---------- responsive svg host ---------- */

export interface SvgMount {
  /** Re-check width and swap wide/tall if needed */
  go: () => void;
  /** Stop watching the host (call before mounting a different template) */
  dispose: () => void;
}

export function mountSvg(host: HTMLElement, wide: string, tall: string, onMount?: () => void): SvgMount {
  let cur = "";
  const go = (): void => {
    const w = host.clientWidth;
    if (!w) return;
    const L = w < 560 ? "tall" : "wide";
    if (L === cur) return;
    cur = L;
    host.innerHTML = L === "tall" ? tall : wide;
    onMount?.();
  };
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(go) : null;
  ro?.observe(host);
  window.addEventListener("resize", go);
  go();
  return {
    go,
    dispose: () => {
      ro?.disconnect();
      window.removeEventListener("resize", go);
    },
  };
}

/** Fill a `<g id=fins data-b="x0,x1,y0,y1">` with vertical fin lines. */
export function drawFins(g: Element): void {
  const [x0, x1, y0, y1] = (g.getAttribute("data-b") ?? "0,0,0,0").split(",").map(Number);
  let t = "";
  for (let x = x0; x < x1; x += 8) t += `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}" stroke="var(--line)" stroke-width="1"/>`;
  g.innerHTML = t;
}

/* ---------- readings rows + style cache ---------- */

export function readingsRows(container: HTMLElement, rows: [string, string][], prefix: string): void {
  container.innerHTML = rows.map(([k, l]) => `<div class="rrow" id="${prefix}${k}"><span class="rl">${l}</span><span class="rv">—</span><span class="rs"></span></div>`).join("");
}

export function setRow($: Q, id: string, val: string, sub: string, state: string): void {
  const e = $(`#${id}`);
  e.className = `rrow ${state}`;
  (e.children[1] as HTMLElement).textContent = val;
  (e.children[2] as HTMLElement).textContent = sub;
}

export class StyleCache {
  private last = new Map<string, string>();
  set(el: HTMLElement | SVGElement, prop: string, v: string, key?: string): void {
    const kk = key ?? `${el.id}${prop}`;
    if (this.last.get(kk) === v) return;
    this.last.set(kk, v);
    (el.style as unknown as Record<string, string>)[prop] = v;
  }
  clear(): void {
    this.last.clear();
  }
}

export function listHtml(ul: HTMLElement & { _h?: string }, items: [string, string][]): void {
  const html = items.map(([l, t]) => `<li class="${l}">${t}</li>`).join("");
  if (ul._h !== html) {
    ul._h = html;
    ul.innerHTML = html;
  }
}
