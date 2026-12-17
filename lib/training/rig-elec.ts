/**
 * Electrical tab controller: the electric box drawn around the real control
 * board, a two-probe meter, jumpers and swaps, Dometic's troubleshooting
 * procedures as live checklists, and "condemn the part" service calls.
 */
import { ELEC_DEFAULTS, NETS, canReversePolarity, elecStep, hardwareFor, initialElecState, inspect, measure, netById, type ElecParams, type ElecState, type Hardware, type Inspect, type MeterFn } from "./elec-model";
import { PARTS, PROCEDURES, condemnForSet, faultsFor, partLabel, type Action, type ElecFault } from "./elec-procedures";
import { ELEC_CASES } from "./cases";
import { forKind } from "./faults";
import { elecSpec, type ElecSpec } from "./sim-spec";
import { boardFace, elecBoardSvg } from "./svg-elec";
import { StyleCache, bindPresets, buildControls, esc, f0, f1, f2, listHtml, mountSvg, readingsRows, segBind, setRow, resetInto, shuffle, type ControlGroup, type Preset, type SvgMount } from "./rig-ui";
import type { SectionCtx } from "./rig-progress";
import type { UnitModel, VoltageSpec } from "./types";
import { bus } from "./control-bus";

export interface ElecSection {
  speed: number;
  setUnit(unit: UnitModel, v: VoltageSpec): void;
  step(dt: number): void;
  render(dtReal: number): void;
  onShow(): void;
}

const ROWS: [string, string][] = [["vt", "Voltage at unit"], ["ic", "Compressor amps"], ["oth", "Blower / pump"], ["shell", "Compressor shell"]];
const TOOL_KEYS: (keyof ElecParams)[] = ["fanManual", "jComp", "jFan", "jOverload", "jHps", "jPrpTrig", "jPrpPump", "swapDisplay", "swapCable"];
const INSPECTS: [Inspect, string][] = [["led", "POWER light on the board"], ["fault", "Fault code on the display"], ["cable", "Display cable & jacks"], ["jp1", "JP1 CW jumper"], ["hpsPlug", "HP/LP plug on the board"], ["mov", "MOV on the board"], ["loom", "Blower wire loom"], ["cap", "Run capacitor"], ["overload", "Compressor shell / overload"], ["box", "Inside the electric box"], ["prpLeds", "Pump relay panel LEDs"]];

interface Quiz {
  fault: ElecFault;
  casefile?: { found?: string[]; fix?: string; jobs?: number };
  answered: boolean;
  strikes: number;
  cannon: string[];
}

function toolGroups(H: Hardware): ControlGroup[] {
  const jump: ControlGroup["items"] = [
    { id: "jComp", type: "toggle", label: "Jumper L1 → COMP L1 (bypass the board output)" },
    { id: "jFan", type: "toggle", label: "Jumper L1 → FAN L1" },
    { id: "jOverload", type: "toggle", label: "Jumper across the thermal overload" },
    { id: "jHps", type: "toggle", label: "Jumper HP / LP at the board" },
  ];
  if (H.prp) jump.push({ id: "jPrpTrig", type: "toggle", label: "Pump relay: L1–L2 power → an A–B input" }, { id: "jPrpPump", type: "toggle", label: "Pump relay: L1 power → L1 pump out" });
  return [
    { name: "At the display", items: [{ id: "call", type: "toggle", label: "Calling for cooling (power on)", disabled: () => bus.controls }, { id: "fanManual", type: "toggle", label: "Fan on manual (not auto)" }] },
    { name: "Jumpers", items: jump },
    { name: "Swap in known-good parts", items: [{ id: "swapDisplay", type: "toggle", label: "Tester display" }, { id: "swapCable", type: "toggle", label: "Tester display cable" }] },
    { name: "Power", items: [{ id: "breaker", type: "toggle", label: "A/C breaker ON" }, { id: "hold", type: "toggle", label: "Bypass breaker, ELCI & overload trips (training only)" }] },
  ];
}

function setupGroups(S: ElecSpec): ControlGroup[] {
  return [{ name: "Supply", items: [
    { id: "vPct", type: "range", label: "Dock voltage", min: 70, max: 110, step: 1, unit: "% of nominal" },
    { id: "revPol", type: "toggle", label: "Reverse polarity at the pedestal (115 V only)", disabled: () => !canReversePolarity(S) },
  ] }];
}

export function createElecSection(ctx: SectionCtx): ElecSection {
  const { $ } = ctx;
  let unit!: UnitModel, S!: ElecSpec, H!: Hardware;
  const ep: ElecParams = { ...ELEC_DEFAULTS };
  let es: ElecState = initialElecState();
  let syncTools: () => void = () => {}, syncSetup: () => void = () => {}, updChips: () => void = () => {};
  let svgMount: SvgMount | null = null;
  const sc = new StyleCache();
  let explainT = 0;
  let log: Action[] = [];
  let probes: { a: string; b: string } = { a: "", b: "" };
  let nextProbe: "a" | "b" = "a";
  let fn: MeterFn = "VAC";
  let lastMeasKey = "";
  let quiz: Quiz | null = null;
  let quizMode = false;
  let lastQuizId = "";
  let findings: [string, string][] = [];
  const section: ElecSection = { speed: 10, setUnit, step, render, onShow: () => svgMount?.go() };

  readingsRows($("#eReadings"), ROWS, "er-");
  fillProbeSelects();
  buildInspect();
  buildProcs();

  function fillProbeSelects(): void {
    const groups = [...new Set(NETS.map((n) => n.group))];
    const opts = `<option value="">—</option>` + groups.map((g) => `<optgroup label="${g}">${NETS.filter((n) => n.group === g).map((n) => `<option value="${n.id}">${esc(n.label)}</option>`).join("")}</optgroup>`).join("");
    $<HTMLSelectElement>("#mA").innerHTML = opts;
    $<HTMLSelectElement>("#mB").innerHTML = opts;
  }

  function hwFor(u: UnitModel): Hardware {
    return hardwareFor({ compressor: u.compressor, btu: u.btu, dcBlower: !!u.visual.dcBlower, prp: !!bus.link.pumpRelayId, triac: bus.link.compressorSwitch === "triac", inverter: S.inverter });
  }

  function setUnit(u: UnitModel, v: VoltageSpec): void {
    unit = u;
    S = elecSpec(u, v);
    H = hwFor(u);
    resetInto(ep, ELEC_DEFAULTS);
    es = initialElecState(es.strikes);
    log = []; findings = []; probes = { a: "", b: "" }; nextProbe = "a"; lastMeasKey = "";
    mountBoard();
    syncTools = buildControls($("#elecTools"), toolGroups(H), ep as unknown as Record<string, unknown>, "et-", onToolChange);
    syncSetup = buildControls($("#elecControls"), setupGroups(S), ep as unknown as Record<string, unknown>, "e-");
    const presets: Preset[] = [["Normal", {}], ...faultsFor(H, unit.kind).map((f): Preset => [f.label, f.set as Record<string, unknown>])];
    updChips = bindPresets($("#elecPresets"), presets, ep as unknown as Record<string, unknown>, ELEC_DEFAULTS as unknown as Record<string, unknown>, ["hold", ...TOOL_KEYS], () => { Object.assign(es, { brkTrip: false, elci: false, brkT: 0, code: "", pumpNF: 0, heat: 0, olOpen: false }); log = []; findings = []; });
    renderProcs();
    if (quizMode) newQuiz();
  }

  function mountBoard(): void {
    const svg = elecBoardSvg(H, boardFace(bus.link.boardId));
    svgMount?.dispose();
    svgMount = mountSvg($("#elecHost"), svg, svg, () => { sc.clear(); bindNets(); });
  }

  function bindNets(): void {
    const host = $("#elecHost");
    host.onclick = (e) => {
      const g = (e.target as Element).closest(".net") as SVGGElement | null;
      if (!g) return;
      probe(g.dataset.net ?? "");
    };
    host.onkeydown = (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const g = (e.target as Element).closest(".net") as SVGGElement | null;
      if (!g) return;
      e.preventDefault();
      probe(g.dataset.net ?? "");
    };
  }

  function probe(id: string): void {
    if (!id) return;
    if (fn === "A") { probes = { a: id, b: "" }; }
    else if (nextProbe === "a") { probes = { a: id, b: probes.b === id ? "" : probes.b }; nextProbe = "b"; }
    else { probes = { a: probes.a === id ? "" : probes.a, b: id }; nextProbe = "a"; }
    $<HTMLSelectElement>("#mA").value = probes.a;
    $<HTMLSelectElement>("#mB").value = probes.b;
    meterShow();
  }

  function onToolChange(id: string): void {
    const k = id as keyof ElecParams;
    if (TOOL_KEYS.includes(k) && k.startsWith("j")) log.push({ kind: "jumper", id: k, on: !!ep[k] });
    else if (k === "swapDisplay" || k === "swapCable") { if (ep[k]) log.push({ kind: "swap", what: k === "swapDisplay" ? "display" : "cable" }); }
    else log.push({ kind: "toggle", id: k, on: !!ep[k] });
    if (k === "breaker" && ep.breaker) es.capDis = false;
  }

  function applyPanel(): void {
    ep.pumpRelayFault = bus.link.pumpRelayId ? bus.link.pumpRelayFault : ep.pumpRelayFault;
    ep.phantomVolts = bus.link.phantomVolts;
    const H2 = hwFor(unit);
    if (H2.prp !== H.prp || H2.triac !== H.triac) { H = H2; mountBoard(); syncTools = buildControls($("#elecTools"), toolGroups(H), ep as unknown as Record<string, unknown>, "et-", onToolChange); }
    if (!bus.controls) { if (bus.source === "keypad" && !bus.quiz && !bus.link.live) ep.call = false; return; }
    const d = bus.demand(bus.telemetry.cabin);
    ep.call = bus.state.power && d.call;
  }

  function step(dt: number): void { applyPanel(); elecStep(es, ep, S, H, dt); }

  function logStrike(): void { es.strikes++; if (quiz && !quiz.answered) quiz.strikes++; }

  function meterShow(): void {
    const r = measure(fn, probes.a, probes.b, ep, es, S, H);
    const key = `${fn}|${probes.a}|${probes.b}`;
    if (key !== lastMeasKey && probes.a && (probes.b || fn === "A")) {
      lastMeasKey = key;
      log.push({ kind: "measure", fn, a: probes.a, b: probes.b });
      if (r.danger) logStrike();
    }
    $("#mFn").textContent = { VAC: "V~", VDC: "V⎓", "Ω": "Ω", "µF": "µF", A: "A~ clamp" }[fn];
    const w = $("#mWarn");
    if (r.danger) { $("#mVal").textContent = "---"; $("#mUnit").textContent = ""; w.hidden = false; w.textContent = r.danger; }
    else { $("#mVal").textContent = r.v ?? "---"; $("#mUnit").textContent = (r.v === "OL" || r.v === "---" || r.v === "n/a" ? "" : fn === "A" ? "A" : fn === "Ω" ? "Ω" : fn === "µF" ? "µF" : "V") + (r.sub ? ` · ${r.sub}` : ""); w.hidden = true; }
    $("#mProbes").textContent = fn === "A" ? `clamp: ${netById(probes.a)?.label ?? "—"}` : `A: ${netById(probes.a)?.label ?? "—"}  ·  B: ${netById(probes.b)?.label ?? "—"}`;
    $("#mStrikes").textContent = String(es.strikes);
  }

  segBind($("#mFnSeg"), (v) => { fn = v as MeterFn; if (fn === "A") probes = { a: probes.a, b: "" }; nextProbe = "a"; meterShow(); });
  $("#mA").addEventListener("change", () => { probes = { ...probes, a: $<HTMLSelectElement>("#mA").value }; meterShow(); });
  $("#mB").addEventListener("change", () => { probes = { ...probes, b: $<HTMLSelectElement>("#mB").value }; meterShow(); });
  $("#mDis").addEventListener("click", () => {
    if (es.power || (canReversePolarity(S) && ep.revPol && !es.elci)) {
      logStrike();
      const w = $("#mWarn"); w.hidden = false; w.textContent = "Circuit is live. Lock out the breaker and verify dead before you put a discharge tool on the capacitor.";
      $("#mStrikes").textContent = String(es.strikes);
      return;
    }
    es.capDis = true; lastMeasKey = ""; meterShow();
  });

  function buildInspect(): void {
    $("#elecInspect").innerHTML = INSPECTS.map(([id, label]) => `<button type="button" class="chip" data-i="${id}">${label}</button>`).join("") + `<button type="button" class="chip" data-i="reset">Reset the board</button>`;
    $("#elecInspect").onclick = (e) => {
      const b = (e.target as HTMLElement).closest("button") as HTMLButtonElement | null;
      if (!b) return;
      const id = b.dataset.i ?? "";
      if (id === "reset") {
        log.push({ kind: "reset", what: "board" });
        const face = boardFace(bus.link.boardId).name;
        if (!es.boardOn) findings.unshift(["warn", `Board reset: nothing happens, the board has no power. ${face}`]);
        else { es.code = ""; findings.unshift(["info", bus.link.boardId === "dglc" ? "DGLC reset: power on at the breaker, unit off at the display, JP3 jumpered a few seconds, jumper off. Lockout cleared." : "U-board reset: breaker off, display unplugged, on 30 s, off, display back on, on. Lockout cleared."]); }
      } else {
        log.push({ kind: "inspect", what: id });
        findings.unshift(["info", inspect(id as Inspect, ep, es, H)]);
      }
      findings = findings.slice(0, 6);
      listHtml($("#elecFindings"), findings);
      renderProcs();
    };
  }

  function buildProcs(): void {
    $("#elecProcs").innerHTML = PROCEDURES.map((p) => `<details class="proc" data-p="${p.id}"><summary><b>${esc(p.title)}</b><span class="procmeta">${esc(p.when)}</span></summary><ol>${p.steps.map((s, i) => `<li data-s="${i}">${esc(s.text)}</li>`).join("")}</ol><p class="note">${esc(p.source)}</p></details>`).join("");
  }

  function renderProcs(): void {
    for (const p of PROCEDURES) {
      const d = $("#elecProcs").querySelector(`[data-p="${p.id}"]`);
      if (!d) continue;
      p.steps.forEach((s, i) => d.querySelector(`[data-s="${i}"]`)?.classList.toggle("done", s.done(log)));
    }
  }

  /* ---- quiz ---- */
  function pool(): { fault: ElecFault; casefile?: Quiz["casefile"] }[] {
    const cat = faultsFor(H, unit.kind).map((fault) => ({ fault }));
    const cases = ELEC_CASES.filter((c) => c.kinds.includes(unit.kind) && !(S.inverter && "cap" in c.set) && !("revPol" in c.set && !canReversePolarity(S)) && !("pumpRelay" in c.set && H.prp)).map((c0) => {
      const c = forKind(c0, unit.kind);
      const fault: ElecFault = { id: c.id, label: c.ans, set: c.set, condemn: condemnForSet(c.set), c: c.c, teach: c.teach };
      return { fault, casefile: { found: c.found, fix: c.fix, jobs: c.jobs } };
    });
    return [...cat, ...cases];
  }

  function newQuiz(): void {
    const ps = pool().filter((x) => x.fault.id !== lastQuizId);
    const pick = ps[Math.floor(Math.random() * ps.length)];
    lastQuizId = pick.fault.id;
    quiz = { fault: pick.fault, casefile: pick.casefile, answered: false, strikes: 0, cannon: [] };
    resetInto(ep, ELEC_DEFAULTS, pick.fault.set, { hold: false });
    es = initialElecState(es.strikes);
    log = []; findings = []; probes = { a: "", b: "" }; lastMeasKey = "";
    listHtml($("#elecFindings"), findings);
    $("#elecComplaint").textContent = `"${pick.fault.c}"`;
    const parts = shuffle(PARTS.filter((p) => !p.show || p.show(H)));
    $("#elecParts").innerHTML = `<p class="qhint">Work it like the deck says, then condemn the part. Wrong parts count as the parts cannon.</p>` + parts.map((p) => `<button type="button" class="choice" data-part="${p.id}">${esc(p.label)}</button>`).join("");
    $("#elecCannon").textContent = "0";
    $("#elecResult").hidden = true;
    $("#elecExplainCard").hidden = true;
    syncTools(); syncSetup(); renderProcs(); meterShow();
  }

  $("#elecParts").onclick = (e) => {
    const b = (e.target as HTMLElement).closest("button.choice") as HTMLButtonElement | null;
    if (!b || !quiz || quiz.answered) return;
    const part = b.dataset.part ?? "";
    log.push({ kind: "condemn", part });
    if (quiz.fault.condemn.includes(part)) {
      quiz.answered = true;
      b.classList.add("right");
      $("#elecParts").querySelectorAll<HTMLButtonElement>("button.choice").forEach((x) => { x.disabled = true; });
      const ok = quiz.cannon.length === 0;
      const r = $("#elecResult");
      r.hidden = false;
      const cf = quiz.casefile?.found ? `<div class="casefile"><p class="cf-h">From our job history${quiz.casefile.jobs ? ` · about ${quiz.casefile.jobs} calls like this since 2019` : ""}</p><ol>${quiz.casefile.found.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>${quiz.casefile.fix ? `<p class="cf-fix"><b>Fix:</b> ${esc(quiz.casefile.fix)}</p>` : ""}</div>` : "";
      const alsoOk = quiz.fault.condemn.length > 1 ? ` Also on this call: ${quiz.fault.condemn.filter((x) => x !== part).map(partLabel).map(esc).join(", ")}.` : "";
      r.innerHTML = `<b>${ok ? "Correct, clean call" : `Correct, but you condemned ${quiz.cannon.length} good part${quiz.cannon.length > 1 ? "s" : ""} first`}</b> · It was: ${esc(quiz.fault.label)}.${alsoOk}<br>${esc(quiz.fault.teach)}${quiz.strikes ? `<br><span style="color:var(--crit)">Safety strikes on this call: ${quiz.strikes}.</span>` : ""}${cf}`;
      $("#elecExplainCard").hidden = false;
      ctx.log("Electrical", quiz.fault.label, ok, quiz.strikes);
    } else {
      quiz.cannon.push(part);
      b.classList.add("wrong");
      b.disabled = true;
      $("#elecCannon").textContent = String(quiz.cannon.length);
    }
  };
  $("#elecNewQ").addEventListener("click", newQuiz);
  const resetBrk = (): void => { es.brkTrip = false; es.elci = false; es.brkT = 0; };
  $("#elecReset").addEventListener("click", resetBrk);
  $("#elecQReset").addEventListener("click", resetBrk);
  segBind($("#elecSpeed"), (v) => { section.speed = +v; });
  segBind($("#elecModeSeg"), (m) => {
    quizMode = m === "quiz";
    bus.quiz = quizMode;
    $("#elecCtrlCard").hidden = quizMode;
    $("#elecQuizCard").hidden = !quizMode;
    $("#elecExplainCard").hidden = quizMode && !(quiz?.answered);
    if (quizMode) newQuiz();
    else { quiz = null; resetInto(ep, ELEC_DEFAULTS); es = initialElecState(es.strikes); log = []; findings = []; listHtml($("#elecFindings"), findings); syncTools(); syncSetup(); updChips(); renderProcs(); }
  });

  /* ---- drawing ---- */
  function renderSvg(): void {
    const host = $("#elecHost");
    if (!host.querySelector("#ledPower")) return;
    const p = ep, s = es;
    const rev = canReversePolarity(S) && p.revPol;
    const cls = (id: string, c: string, on: boolean): void => { host.querySelector(id)?.classList.toggle(c, on); };
    const L = (id: string, on: boolean): void => cls(id, "live", on);
    L("#w1", true); L("#w2", s.power || (rev && !s.elci)); L("#w3", s.power); L("#w3b", true); L("#w3c", s.power);
    L("#w5", s.compPowered || (s.compCmd && p.compWireOff)); L("#w5b", s.cLive); L("#wCap", s.cLive && p.cap !== "open" && !S.inverter);
    L("#w7", s.fanPowered); L("#w6", s.pumpCmd || p.jPrpTrig); L("#w6b", s.pumpPowered); L("#w8", s.valveOn); L("#wDisp", s.displayLit);
    cls("#ledPower", "on", s.boardOn); cls("#ledFault", "fault", !!s.code && s.boardOn); cls("#polLed", "fault", rev);
    cls("#prpPower", "on", H.prp && s.power && p.pumpRelayFault !== "noPower"); cls("#prpPump", "on", H.prp && s.prpOut);
    cls("#k0", "on", s.compCmd); cls("#k1", "on", s.fanCmd); cls("#k2", "on", s.pumpCmd); cls("#k3", "on", s.valveOn);
    cls("#jp1", "cut", p.cwJumperCut); cls("#mov", "burnt", p.mov === "burnt");
    const lever = host.querySelector("#brkLever") as SVGRectElement | null;
    if (lever) lever.setAttribute("y", String(210 + (p.breaker && !s.brkTrip ? 0 : s.brkTrip ? 10 : 20)));
    const brkTxt = host.querySelector("#brkTxt"); if (brkTxt) brkTxt.textContent = s.brkTrip ? "TRIPPED" : p.breaker ? "ON" : "OFF";
    const disp = host.querySelector("#dispTxt"); if (disp) disp.textContent = !s.displayLit ? "" : s.code ? s.code : p.call ? (p.fanManual ? "COOL · FAN HI" : "COOL") : "OFF";
    const ec = host.querySelector("#ecomp");
    ec?.classList.toggle("shake", s.mode === "run"); ec?.classList.toggle("hum", s.mode === "lr");
    const body = host.querySelector("#ecompBody") as SVGElement | null; if (body) body.style.fill = s.heat > 0.6 || s.olOpen ? "color-mix(in srgb,var(--crit) 30%,var(--panel2))" : "var(--panel2)";
    const ct = host.querySelector("#ecompTxt"); if (ct) ct.textContent = { run: "Running", lr: "Humming, not turning", ol: "Silent · overload open", dead: "Silent", off: "Off", nowire: "Silent · nothing at C" }[s.mode] ?? "Off";
    const capBody = host.querySelector("#capBody") as SVGElement | null; if (capBody) capBody.style.stroke = p.cap === "shorted" ? "var(--crit)" : p.cap === "open" ? "var(--warn)" : "var(--ink)";
    const capTxt = host.querySelector("#capTxt"); if (capTxt) capTxt.textContent = S.inverter ? "inverter: no cap" : p.cap === "shorted" ? "BULGED" : `${S.cap} µF typ.`;
    const fs = host.querySelector("#efan") as HTMLElement | null, ps = host.querySelector("#epump") as HTMLElement | null;
    if (fs) { sc.set(fs, "animationPlayState", s.fanRun ? "running" : "paused", "ef1"); sc.set(fs, "animationDuration", p.fanCap === "weak" ? "1.4s" : ".45s", "ef2"); }
    if (ps) sc.set(ps, "animationPlayState", s.pumpRun ? "running" : "paused", "ep1");
    host.querySelector("#spark")?.setAttribute("opacity", p.grounded && (s.elci || s.cLive) ? "1" : "0");
    placeProbe("#probeA", probes.a); placeProbe("#probeB", fn === "A" ? "" : probes.b);
  }

  function placeProbe(id: string, netId: string): void {
    const host = $("#elecHost");
    const g = host.querySelector(id) as SVGGElement | null;
    if (!g) return;
    const dot = netId ? (host.querySelector(`.net[data-net="${netId}"] .netdot`) as SVGCircleElement | null) : null;
    if (!dot) { g.setAttribute("hidden", ""); return; }
    g.removeAttribute("hidden");
    g.setAttribute("transform", `translate(${dot.getAttribute("cx")},${dot.getAttribute("cy")})`);
  }

  function render(dtReal: number): void {
    const p = ep, s = es;
    renderSvg();
    const chip = (l: string, v: string, c = ""): string => `<span class="st ${c}">${l} <b>${v}</b></span>`;
    $("#eChips").innerHTML = [
      chip("Breaker", s.brkTrip ? "Tripped" : p.breaker ? "On" : "Off", s.brkTrip ? "crit" : p.breaker ? "ok" : "warn"),
      chip("ELCI", s.elci ? "Tripped" : "OK", s.elci ? "crit" : "ok"),
      chip("Board", !s.power ? "No power" : !s.boardOn ? "Dead" : s.code ? s.code : s.compCmd ? "Compressor out" : s.callSeen ? "Calling" : "Standby", !s.power || s.code ? "crit" : !s.boardOn ? "crit" : ""),
      chip("Display", s.displayLit ? "Lit" : s.boardOn ? "Dark" : "—", s.boardOn && !s.displayLit ? "crit" : ""),
      canReversePolarity(S) ? chip("Polarity", p.revPol ? "Reversed" : "OK", p.revPol ? "crit" : "ok") : "",
    ].join("");
    setRow($, "er-vt", s.power ? `${f1(s.Vt)} V` : "0 V", `${f0((s.Vt / S.nom) * 100)}% of ${S.nom} V plate · drop ${f1(Math.max(0, s.Vs - s.Vt))} V`, !s.power ? "" : s.Vt < 0.9 * S.nom ? "crit" : s.Vt < 0.95 * S.nom ? "warn" : "good");
    setRow($, "er-ic", `${f2(s.I.comp)} A`, `RLA ${f1(S.RLA)} A · LRA ${f1(S.LRA)} A${S.inverter ? " (ramp start)" : ""}`, s.mode === "lr" ? "crit" : s.mode === "run" ? (s.I.comp > S.RLA * 1.12 ? "warn" : "good") : "");
    setRow($, "er-oth", `${f2(s.I.fan)} / ${f2(s.I.pump)} A`, s.fanPowered && !s.fanRun ? "Blower has power, not running" : p.fanCap === "weak" && s.fanRun ? "Blower running slow" : "", s.compCmd && s.I.pump === 0 && S.PA > 0 ? "crit" : "");
    setRow($, "er-shell", s.olOpen ? "Hot · overload open" : s.heat > 0.5 ? "Hot" : s.heat > 0.2 ? "Warm" : "Normal", "A tripped overload never shows on the display", s.olOpen ? "crit" : s.heat > 0.5 ? "warn" : "");
    $("#plate").textContent = `DATA PLATE  ${unit.model} · ${S.nom} V ${S.phase}Ø · RLA ${f1(S.RLA)} A · LRA ${f1(S.LRA)} A · ${S.inverter ? "inverter drive" : `run cap ${S.cap} µF (typical)`} · breaker ${S.BRK} A · ${boardFace(bus.link.boardId).name}${H.startAssist === "ptcr" ? " · PTCR" : H.startAssist === "relay" ? " · start relay + cap" : ""}${H.dcBlower ? " · DC blower" : ""}${unit.verified ? "" : " · typical numbers"}`;
    meterShow();
    explainT -= dtReal;
    if (explainT <= 0) { explainT = 0.4; explain(); syncTools(); syncSetup(); renderProcs(); }
  }

  function explain(): void {
    const p = ep, s = es, L: [string, string][] = [];
    const add = (l: string, t: string): void => { L.push([l, t]); };
    const rev = canReversePolarity(S) && p.revPol && !s.elci;
    if (s.elci) add("crit", "ELCI tripped on ground fault: current leaked from a winding to the shell. Power off, C to ground: a good compressor reads OL.");
    if (s.brkTrip) add("crit", `A/C breaker tripped on overcurrent (${S.BRK} A). Repeated locked-rotor starts heat it until it lets go.`);
    if (rev) add("crit", p.breaker ? "Reverse polarity: hot and neutral swapped at the pedestal. Everything runs, the 'neutral' is at line voltage to ground." : "Breaker OFF but the unit is still live: the single-pole breaker opened the neutral. Verify dead to ground.");
    if (!p.breaker && !rev) add("info", "Breaker off. Verify dead at the terminal block (L1–G, L2–G) before resistance tests.");
    if (s.power && !s.boardOn) add("crit", "Line voltage at the box, POWER LED dark: the board's supply is dead (or the MOV took a spike). Prove cable and display first anyway.");
    if (s.boardOn && !s.displayLit) add("warn", p.twoDisplays ? "Two displays plugged in: the board talks to neither." : "Board has power, display dark: cable and jacks first, then a tester cable and display, then the board.");
    if (s.boardOn && s.callSeen && p.cwJumperCut) add("crit", "JP1 (CW) jumper is cut: the board runs fan and valve like an air handler and never energizes COMP.");
    if (s.code === "HPF") add("crit", p.hps === "water" ? "HPF: condenser too hot to touch. Water flow, not the switch." : p.hps === "air" ? "HPF in heat: airflow, the evaporator is the condenser now." : p.hpsPlugReversed ? "HPF right away: check the HP/LP plug orientation before you ohm anything." : p.hps === "wire" ? "HPF right away, switch ohms closed: the wire or crimp to the switch." : p.hps === "switch" ? "HPF right away with strong water flow: jump the switches at the board, then ohm the HP switch." : "Board locked out on HPF: no seawater while the compressor ran. Cycle the call to reset.");
    if (s.code === "LPF") add("warn", "LPF: jump at the board, then ohm the LP switch, then the charge.");
    if (s.code === "LO AC") add("crit", `LO AC: ${f0(s.Vs)} V at the inlet is under the board's cut-in (85 V / 170 V). It will not start the compressor. Document the dock voltage.`);
    if (s.compCmd && !s.compPowered && p.compWireOff) add("crit", "COMP L1 is live at the strip, nothing at the compressor: the lead is off or burnt off.");
    if (s.compCmd && !s.cLive && !p.compWireOff && !p.jOverload) add("crit", s.olOpen ? "Voltage at the lead side of the overload, none at C: the internal overload tripped. Let it cool; a tripped overload never shows on the display." : "Voltage at the lead side, none at C, shell cold: the thermal overload failed open. Jump it or ohm it.");
    if (s.callSeen && !s.compCmd && !s.code && p.relay === "open") add("warn", "Board calling, nothing at COMP L1. Jumper L1 to COMP L1: if it runs, the board output (relay / triac) is gone.");
    if (s.callSeen && !s.compCmd && p.softStart === "failed") add("warn", "Board calling, SmartStart faulted: the soft starter is between COMP L1 and the compressor. Bypass it to prove it.");
    if (p.relay === "welded" && !p.call && s.compCmd) add("warn", "Compressor running with no call: power off at the display, breaker off, COMP L1 to Power L1 reads zero ohms = relay shorted, replace the board.");
    if (s.mode === "lr") add("crit", `Locked rotor: ${f1(s.I.comp)} A near LRA ${f1(S.LRA)} A. Cap first (open / shorted / weak), then start assist (${H.startAssist === "ptcr" ? "PTCR ~37 Ω" : H.startAssist === "relay" ? "start relay 1–2 closed, coil 2–5, start cap µF" : "none on this size"}), then windings, then voltage under start.`);
    if (s.mode === "dead") add("crit", "Voltage at C–R, no hum, no amps: open run winding.");
    if (s.mode === "run" && p.cap === "weak" && !S.inverter) add("warn", `Running on a weak cap: ${f2(s.I.comp)} A against ${f1(S.RLA)} A RLA, shell heating. Match µF and voltage; a Rechi wants more µF than the Tecumseh it replaced.`);
    if (s.Vt < 0.9 * S.nom && s.power) add("warn", `Only ${f0(s.Vt)} V at the unit (${f0((s.Vt / S.nom) * 100)}% of plate). Below 90% motors draw more and run hot; below about 80% the compressor may not start.`);
    if ((p.loose || p.undersized) && s.power) add("warn", `Wiring drops ${f1(s.Vs - s.Vt)} V under load: heat at the bad lug or an undersized run.`);
    if (s.fanPowered && !s.fanRun) add("warn", H.dcBlower ? (p.dcSupply === "no10v" ? "DC blower has 230 V but no 10 V on the red wire: supply / daughter board." : p.jFan && !s.fanCmd ? "Jumping L1 to FAN L1 only feeds the DC blower's supply. Without the 0–10 V signal from the board it will not run." : "DC blower powered but not turning: loom, 10 V supply, signal, motor.") : p.fanLoom === "loose" ? "FAN L1 live at the strip, nothing at the motor terminal: the loom." : p.fanCap === "open" ? "Blower hums with line voltage at the motor: open blower cap." : "Blower has voltage and is silent: motor.");
    if (s.boardOn && s.callSeen && !s.fanCmd && !s.fanPowered && p.fanRelay === "open") add("warn", "Nothing at FAN L1 with the fan on manual: jump L1 to FAN L1. Runs = board output.");
    if (s.compCmd && s.mode === "run" && s.I.pump === 0 && S.PA > 0) add("warn", H.prp ? "Pump dead with the compressor running: pump relay LEDs first (POWER, PUMP), then AC in, trigger A–B, PMP out, then the pump itself." : "Pump dead with the compressor running: PUMP L1 at the strip, then the pump. No seawater = HPF in about a minute.");
    if (p.mov === "burnt") add("info", "Burnt MOV: not a fuse, a sign the board took a voltage spike. Find the spike source.");
    if (p.phantomVolts && H.triac && s.power && (p.compWireOff || (s.callSeen && !s.compCmd))) add("info", "Triac output with no load: the meter can read line-ish volts even when it is not gated on. Put a load on it before you believe the reading.");
    if (!L.length && s.power && s.mode === "run") add("ok", `Normal: ${f0(s.Vt)} V at the unit, compressor ${f2(s.I.comp)} A against ${f1(S.RLA)} A RLA, blower${S.PA > 0 ? " and pump" : ""} running.`);
    if (!L.length) add("info", "Breaker on and call for cooling to see the circuit run. Click two points on the drawing to put the probes on them.");
    updChips();
    listHtml($("#eExplain"), L);
  }

  return section;
}
