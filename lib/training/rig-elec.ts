/** Electrical tab controller: wiring animation, the virtual meter with safety strikes, explanations and quiz. */
import { ELEC_DEFAULTS, MEASUREMENTS, canReversePolarity, elecStep, initialElecState, measLabel, measure, type ElecParams, type ElecState } from "./elec-model";
import { ELEC_FAULTS, faultsFor, grade, resultHtml, type Fault } from "./faults";
import { ELEC_CASES } from "./cases";
import { elecSpec, type ElecSpec } from "./sim-spec";
import { elecSvg } from "./svg";
import { StyleCache, bindPresets, buildControls, f0, f1, f2, listHtml, mountSvg, readingsRows, segBind, setRow, setSeg, shuffle, resetInto, type ControlGroup, type Preset, type SvgMount } from "./rig-ui";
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

function groups(S: ElecSpec, ep: ElecParams): ControlGroup[] {
  const noCap = (): boolean => S.inverter;
  return [
    { name: "Operation", items: [
      { id: "vPct", type: "range", label: "Dock voltage", min: 75, max: 110, step: 1, unit: "% of nominal" },
      { id: "breaker", type: "toggle", label: "A/C breaker ON" },
      { id: "call", type: "toggle", label: "Thermostat calling for cooling", disabled: () => bus.controls },
      { id: "hold", type: "toggle", label: "Bypass breaker, ELCI & overload trips (training only)" } ] },
    { name: "Supply faults", items: [
      { id: "revPol", type: "toggle", label: "Reverse polarity (115 V only)", disabled: () => !canReversePolarity(S) },
      { id: "loose", type: "toggle", label: "Loose / corroded connection" },
      { id: "undersized", type: "toggle", label: "Undersized wire" } ] },
    { name: "Compressor", items: [
      { id: "cap", type: "seg", label: S.inverter ? "Run capacitor (none: inverter drive)" : "Run capacitor", opts: [["good", "Good"], ["weak", "Weak"], ["open", "Open"], ["shorted", "Shorted"]], disabled: noCap },
      { id: "startOpen", type: "toggle", label: "Start winding open", disabled: noCap },
      { id: "runOpen", type: "toggle", label: "Run winding open" },
      { id: "grounded", type: "toggle", label: "Winding shorted to case" },
      { id: "compWireOff", type: "toggle", label: "Lead burnt off / off the terminal" },
      { id: "seized", type: "toggle", label: "Compressor seized (mechanical)" } ] },
    { name: "Board & motors", items: [
      { id: "displayCable", type: "seg", label: "Keypad / display cable", opts: [["ok", "OK"], ["bad", "Corroded / blank"]] },
      { id: "relay", type: "seg", label: bus.link.compressorSwitch === "triac" ? "Compressor triac (A-548)" : bus.link.compressorSwitch === "relay-board" ? "Compressor relay board (4120050)" : "Compressor relay K1", opts: [["ok", "OK"], ["open", bus.link.compressorSwitch === "triac" ? "Open (no gate)" : "Won't close"], ["welded", bus.link.compressorSwitch === "triac" ? "Shorted" : "Welded"]] },
      { id: "pumpRelay", type: "toggle", label: "Pump relay K2 failed", disabled: () => S.PA === 0 },
      { id: "fanCap", type: "seg", label: "Blower capacitor", opts: [["good", "Good"], ["weak", "Weak"]] } ] },
  ].map((g) => ({ ...g, items: g.items.filter((it) => !(it.id === "revPol" && !canReversePolarity(S)) || ep.revPol) })) as ControlGroup[];
}

function presets(S: ElecSpec): Preset[] {
  const base: Preset[] = [["Normal", {}], ["Open run winding", { runOpen: true }], ["Grounded winding", { grounded: true }], ["Lead burnt off", { compWireOff: true }], ["Seized compressor", { seized: true }], ["Keypad blank", { displayCable: "bad" }], ["Relay won't close", { relay: "open" }], ["Welded relay", { relay: "welded", call: false }], ["Low dock voltage", { vPct: 82 }], ["Loose connection", { loose: true }], ["Weak blower cap", { fanCap: "weak" }]];
  const cap: Preset[] = S.inverter ? [] : [["Open run cap", { cap: "open" }], ["Weak run cap", { cap: "weak" }], ["Shorted run cap", { cap: "shorted" }], ["Open start winding", { startOpen: true }]];
  const rev: Preset[] = canReversePolarity(S) ? [["Reverse polarity", { revPol: true }]] : [];
  const pump: Preset[] = S.PA > 0 ? [["Pump relay failed", { pumpRelay: true }]] : [];
  return [...base.slice(0, 1), ...cap, ...base.slice(1), ...rev, ...pump];
}

export function createElecSection(ctx: SectionCtx): ElecSection {
  const { $ } = ctx;
  let unit!: UnitModel, S!: ElecSpec;
  const ep: ElecParams = { ...ELEC_DEFAULTS };
  let es: ElecState = initialElecState();
  let syncCtl: () => void = () => {}, updChips: () => void = () => {};
  let svgMount: SvgMount | null = null;
  const sc = new StyleCache();
  let explainT = 0;
  let quiz: { f: Fault<ElecParams>; answered: boolean; strikes: number } | null = null;
  let lastQuizId = "";
  let quizMode = false;
  const section: ElecSection = { speed: 10, setUnit, step, render, onShow: () => svgMount?.go() };

  readingsRows($("#eReadings"), ROWS, "er-");

  function fillSel(): void {
    const sel = $<HTMLSelectElement>("#mSel");
    const v = sel.value;
    sel.innerHTML = MEASUREMENTS.map((m) => `<option value="${m.key}">${measLabel(m, S)}</option>`).join("");
    if (v) sel.value = v;
  }

  function setUnit(u: UnitModel, v: VoltageSpec): void {
    unit = u;
    S = elecSpec(u, v);
    resetInto(ep, ELEC_DEFAULTS);
    es = initialElecState(es.strikes);
    const tpl = elecSvg(u.kind);
    svgMount?.dispose();
    svgMount = mountSvg($("#elecHost"), tpl.wide, tpl.tall, () => sc.clear());
    fillSel();
    syncCtl = buildControls($("#elecControls"), groups(S, ep), ep as unknown as Record<string, unknown>, "e-", (id) => { if (id === "breaker" && ep.breaker) es.capDis = false; });
    updChips = bindPresets($("#elecPresets"), presets(S), ep as unknown as Record<string, unknown>, ELEC_DEFAULTS as unknown as Record<string, unknown>, ["hold"], () => { Object.assign(es, { brkTrip: false, elci: false, brkT: 0, boardHPF: false, pumpNF: 0, olOpen: false, heat: 0 }); syncCtl(); });
    if (quizMode) newQuiz();
  }

  function applyPanel(): void {
    ep.pumpRelayFault = bus.link.pumpRelayId ? bus.link.pumpRelayFault : "ok";
    ep.phantomVolts = bus.link.phantomVolts;
    if (!bus.controls) {
      if (bus.source === "keypad" && !bus.quiz && !bus.link.live) ep.call = false;
      return;
    }
    const d = bus.demand(bus.telemetry.cabin);
    ep.call = bus.state.power && d.call;
  }

  function step(dt: number): void { applyPanel(); elecStep(es, ep, S, dt); }

  function logStrike(): void {
    es.strikes++;
    if (quiz && !quiz.answered) quiz.strikes++;
  }

  function meterShow(): void {
    const key = $<HTMLSelectElement>("#mSel").value || MEASUREMENTS[0].key;
    const m = MEASUREMENTS.find((x) => x.key === key) ?? MEASUREMENTS[0];
    const r = measure(key, ep, es, S);
    $("#mFn").textContent = { V: "VAC", A: "A~ clamp", "Ω": "Ω", "µF": "µF" }[m.unit];
    const w = $("#mWarn");
    if (r.danger) { $("#mVal").textContent = "---"; $("#mUnit").textContent = ""; w.hidden = false; w.textContent = r.danger; }
    else { $("#mVal").textContent = r.v ?? "---"; $("#mUnit").textContent = m.unit + (r.sub ? ` · ${r.sub}` : ""); w.hidden = true; }
    $("#mStrikes").textContent = String(es.strikes);
  }

  $("#mSel").addEventListener("change", () => {
    const r = measure($<HTMLSelectElement>("#mSel").value, ep, es, S);
    if (r.danger) logStrike();
    meterShow();
  });
  $("#mDis").addEventListener("click", () => {
    if (es.power || (canReversePolarity(S) && ep.revPol && !es.elci)) {
      logStrike();
      const w = $("#mWarn");
      w.hidden = false;
      w.textContent = "Circuit is live. Lock out the breaker and verify dead before you put a discharge tool on the capacitor.";
      $("#mStrikes").textContent = String(es.strikes);
      return;
    }
    es.capDis = true;
    meterShow();
  });

  function renderSvg(): void {
    if (!$("#elecHost").querySelector("#polLed")) return;
    const p = ep, s = es;
    const revLed = canReversePolarity(S) && p.revPol;
    $("#polLed").style.fill = revLed ? "var(--crit)" : "var(--panel2)";
    $("#elciLed").style.fill = s.elci ? "var(--crit)" : "var(--ok)";
    const lever = $("#brkLever"), y0 = +(lever.dataset.y0 ?? 0);
    lever.setAttribute("y", String(y0 + (p.breaker && !s.brkTrip ? 0 : s.brkTrip ? 14 : 26)));
    $("#brkTxt").textContent = s.brkTrip ? "TRIPPED" : p.breaker ? "ON" : "OFF";
    const revLive = revLed && !s.elci;
    const L = (id: string, on: boolean): void => { $(id).classList.toggle("live", on); };
    L("#w1", true); L("#w2", !s.elci); L("#w3", s.power || revLive); L("#w4", s.power || revLive);
    L("#w5", s.relay); L("#wCap", s.relay && p.cap !== "open" && !S.inverter); L("#w6", s.I.pump > 0); L("#w7", s.I.fan > 0);
    $("#k1").style.fill = s.relay ? "var(--hot)" : "var(--muted)";
    $("#k2").style.fill = s.I.pump > 0 ? "var(--hot)" : "var(--muted)";
    $("#k3").style.fill = s.I.fan > 0 ? "var(--hot)" : "var(--muted)";
    $("#boardDisp").textContent = !s.power || p.displayCable === "bad" ? "" : s.boardHPF ? "HPF" : p.call ? "COOL" : "STBY";
    const ec = $("#ecomp");
    ec.classList.toggle("shake", s.mode === "run");
    ec.classList.toggle("hum", s.mode === "lr");
    $("#ecompBody").style.fill = s.heat > 0.6 || s.olOpen ? "color-mix(in srgb,var(--crit) 30%,var(--panel2))" : "var(--panel2)";
    $("#ecompTxt").textContent = { run: "Running", lr: "Humming, not turning", ol: "Off on internal overload", dead: "Silent", off: "Off", nowire: "Silent (no power at terminal)" }[s.mode] ?? "Off";
    $("#capBody").style.stroke = p.cap === "shorted" ? "var(--crit)" : p.cap === "open" ? "var(--warn)" : "var(--ink)";
    $("#capTxt").textContent = S.inverter ? "INVERTER" : p.cap === "shorted" ? "BULGED" : `RUN ${S.cap}µF`;
    const fs = $("#efan"), ps = $("#epump");
    sc.set(fs, "animationPlayState", s.I.fan > 0 ? "running" : "paused", "ef1");
    sc.set(fs, "animationDuration", p.fanCap === "weak" ? "1.4s" : ".45s", "ef2");
    sc.set(ps, "animationPlayState", s.I.pump > 0 ? "running" : "paused", "ep1");
    $("#spark").setAttribute("opacity", p.grounded && (s.elci || s.relay) ? "1" : "0");
  }

  function render(dtReal: number): void {
    const p = ep, s = es;
    renderSvg();
    const chip = (l: string, v: string, c = ""): string => `<span class="st ${c}">${l} <b>${v}</b></span>`;
    $("#eChips").innerHTML = [
      chip("ELCI", s.elci ? "Tripped" : "OK", s.elci ? "crit" : "ok"),
      chip("Breaker", s.brkTrip ? "Tripped" : p.breaker ? "On" : "Off", s.brkTrip ? "crit" : p.breaker ? "ok" : "warn"),
      chip("Polarity", canReversePolarity(S) ? (p.revPol ? "Reversed" : "OK") : "n/a", canReversePolarity(S) && p.revPol ? "crit" : "ok"),
      chip("Board", s.boardHPF ? "HPF lockout" : !s.power ? "No power" : p.displayCable === "bad" ? "Keypad blank" : p.call ? "Calling" : "Standby", s.boardHPF || (s.power && p.displayCable === "bad") ? "crit" : ""),
    ].join("");
    setRow($, "er-vt", s.power ? `${f1(s.Vt)} V` : "0 V", `${f0((s.Vt / S.nom) * 100)}% of ${S.nom} V nameplate · drop ${f1(Math.max(0, s.Vs - s.Vt))} V`, !s.power ? "" : s.Vt < 0.9 * S.nom ? "crit" : s.Vt < 0.95 * S.nom ? "warn" : "good");
    setRow($, "er-ic", `${f2(s.I.comp)} A`, `RLA ${f1(S.RLA)} A · LRA ${f1(S.LRA)} A${S.inverter ? " (soft start)" : ""}`, s.mode === "lr" ? "crit" : s.mode === "run" ? (s.I.comp > S.RLA * 1.12 ? "warn" : "good") : "");
    setRow($, "er-oth", `${f2(s.I.fan)} / ${f2(s.I.pump)} A`, p.fanCap === "weak" && s.I.fan > 0 ? "Blower running slow" : "", s.power && p.call && s.I.pump === 0 && S.PA > 0 ? "crit" : "");
    setRow($, "er-shell", s.olOpen ? "Hot · OL open" : s.heat > 0.5 ? "Hot" : s.heat > 0.2 ? "Warm" : "Normal", "Internal overload opens when the windings overheat", s.olOpen ? "crit" : s.heat > 0.5 ? "warn" : "");
    $("#plate").textContent = `DATA PLATE  ${unit.model} · ${S.nom} V ${S.phase}Ø · RLA ${f1(S.RLA)} A · LRA ${f1(S.LRA)} A · ${S.inverter ? "inverter drive" : `Run cap ${S.cap} µF ±6% (typical)`} · Breaker ${S.BRK} A${unit.verified ? "" : " · amps typical, verify on plate"}`;
    meterShow();
    explainT -= dtReal;
    if (explainT <= 0) { explainT = 0.35; explain(); syncCtl(); }
  }

  function explain(): void {
    const p = ep, s = es, L: [string, string][] = [];
    const add = (l: string, t: string): void => { L.push([l, t]); };
    const revLive = canReversePolarity(S) && p.revPol && !s.elci;
    if (p.hold) {
      if (p.grounded && s.relay) add("crit", "Winding shorted to case. The ELCI is bypassed for training so the fault stays live. A real ELCI trips at 30 mA. On a boat the compressor shell would be energized: shock hazard.");
      if (s.mode === "lr") add("info", "A real unit would open the overload within seconds and trip the breaker after a few tries. Trips are bypassed here so you can keep measuring.");
      if (s.heat >= 1) add("warn", "Compressor is hot enough that the internal overload would open. That trip is bypassed here.");
      if (p.call && s.mode === "run" && s.I.pump === 0 && s.pumpNF > 75 && S.PA > 0) add("info", "A real board would lock out on HPF by now, because there is no seawater flow.");
    }
    if (s.elci) add("crit", "The ELCI tripped on ground fault: current leaked from a winding to the compressor case and back through the boat's ground. Don't keep resetting it. With power off, check C to ground: a good compressor reads OL (tens of megohms).");
    if (s.brkTrip) add("crit", `The A/C breaker tripped on overcurrent (${S.BRK} A). Repeated locked-rotor starts heat the breaker until it lets go.`);
    if (!p.breaker && !revLive) add("info", "A/C breaker is off. Verify dead at the unit (line to ground and neutral to ground) before you work.");
    if (revLive) add("crit", p.breaker ? "Reverse polarity light is on: hot and neutral are swapped at the pedestal or inlet. Everything still runs, but the \"neutral\" conductor is at 120 V to ground." : "Breaker is OFF but the unit is still live. With reversed polarity the single-pole breaker opened the neutral, and the hot conductor still feeds the unit. Line-to-neutral reads 0 V, which fools people. Measure to ground.");
    if (s.power) explainPowered(add);
    if (!L.length && s.power && s.mode === "run") add("ok", `Normal: ${f0(s.Vt)} V at the unit, compressor ${f2(s.I.comp)} A against ${f1(S.RLA)} A RLA, blower${S.PA > 0 ? " and pump" : ""} running.`);
    if (!L.length) add("info", "Turn the breaker on and call for cooling to see the circuit run.");
    updChips();
    listHtml($("#eExplain"), L);
  }

  function explainPowered(add: (l: string, t: string) => void): void {
    const p = ep, s = es;
    if (p.relay === "open" && p.call) add("warn", "The board is calling for cooling, but there is no voltage at the compressor: K1 contacts aren't closing. Check for coil voltage on the relay, then output voltage.");
    if (p.relay === "welded" && !p.call) add("warn", "Compressor is running with no call for cooling: K1 contacts are welded shut. It will short-cycle and can run with no pump.");
    if (s.mode === "lr") add("crit", `Locked rotor: ${f1(s.I.comp)} A, close to LRA (${f1(S.LRA)} A). The compressor hums but can't turn. Causes: open or shorted run cap, open start winding, voltage too low to start, or a seized compressor.`);
    if (s.mode === "ol") add("warn", "Internal overload is open: the windings got too hot. Voltage is present at C to R but no current flows. With power off, C to R and C to S read open while S to R still reads. That points to a hot overload, not a bad winding. Let it cool before you condemn it.");
    if (s.mode === "dead") add("crit", "Voltage at C to R, 0 A and no hum: the run winding is open. Confirm with power off: C to R reads OL.");
    if (s.mode === "nowire") add("crit", "K1 is closed and the board output is live, but there is no voltage at the compressor terminals and no hum: the lead is burnt off or has fallen off the terminal. We see this on units whose wire chase drops into the drain pan. Windings test fine with power off.");
    if (s.mode === "lr" && p.seized) add("crit", "Cap and windings test good and the voltage is fine, but it still pulls locked-rotor amps: the compressor is mechanically seized. Replace the compressor (and the drier), and find out why it died.");
    if (s.power && p.displayCable === "bad") add("crit", "Board has power but the keypad is blank: no call ever reaches the board. Check the display cable and its RJ connectors for corrosion, swap a known-good keypad, then condemn the board.");
    if (s.mode === "run" && p.cap === "weak" && !S.inverter) add("warn", `Running on a weak capacitor: ${f2(s.I.comp)} A against ${f1(S.RLA)} A RLA. The motor runs inefficiently and heats up until the overload trips.`);
    if (s.Vt < 0.9 * S.nom) add("warn", `Only ${f0(s.Vt)} V at the unit (${f0((s.Vt / S.nom) * 100)}% of nameplate). Below 90% motors draw more amps and run hot. Below about 80% the compressor may not start at all.`);
    if (p.loose || p.undersized) add("warn", `The wiring drops ${f1(s.Vs - s.Vt)} V under load. That voltage turns into heat at the bad connection: discolored terminals, melted insulation, fire risk.`);
    if (p.call && p.pumpRelay && S.PA > 0) add("warn", "Pump has no voltage while the compressor runs. With no seawater, head pressure climbs and the board locks out on HPF.");
    if (s.boardHPF) add("crit", "Board locked out on HPF. Cycle the thermostat call to reset. Here the cause is electrical, not refrigerant.");
    if (p.fanCap === "weak") add("warn", "Blower cap is weak, so the blower runs slow. Low airflow can freeze the coil in cool mode.");
    if (bus.link.pumpRelayId && p.pumpRelayFault !== "ok") add("crit", { noPower: "Pump relay has no power: POWER LED dark, nothing at AC L1-L2. Its own breaker or the feed to the box.", trigger: "This unit's trigger never reaches the relay: the unit calls, PUMP LED stays dark. Pump output on the board, the wire run, or the opto input pair.", open: "PUMP LED lights but PMP L1-L2 stays dead: the triac / relay on the pump board is open. Replace the board (remove the old triac mount first).", stuckOn: "Pump runs with no call: AC L1 to PMP L1 reads zero ohms with power off. Shorted triac or welded relay on the pump board.", fuse: "Pump fuse on the relay is open: lights on, no pump. Find out why it blew before you replace it (pump amps, shorted pump).", ok: "" }[p.pumpRelayFault]);
    if (p.phantomVolts && (p.compWireOff || p.relay === "open") && s.power) add("info", bus.link.compressorSwitch === "triac" ? "Triac output: with no load on it the meter can read line-ish volts even when it is not gated on. Put a load on it (or check amps) before you call it 'on'." : "Snubber leakage: an open relay output still shows some volts with no load. A real call is volts WITH current.");
    if (S.inverter && s.mode === "run") add("info", "Inverter drive: no run capacitor and no locked-rotor surge. Start-up amps ramp instead of spiking, so a 'hums and trips' complaint on this unit points at the drive or its DC bus, not a cap.");
  }

  /* ---- quiz ---- */
  function pool(): Fault<ElecParams>[] {
    return [...faultsFor(ELEC_FAULTS, unit.kind), ...faultsFor(ELEC_CASES, unit.kind)].filter((f) => !(S.inverter && ("cap" in f.set || "startOpen" in f.set)) && !("revPol" in f.set && !canReversePolarity(S)) && !("pumpRelay" in f.set && S.PA === 0));
  }

  function newQuiz(): void {
    const ps = pool().filter((x) => x.id !== lastQuizId);
    const f = ps[Math.floor(Math.random() * ps.length)];
    lastQuizId = f.id;
    quiz = { f, answered: false, strikes: 0 };
    resetInto(ep, ELEC_DEFAULTS, f.set, { hold: false });
    es = initialElecState(es.strikes);
    fillSel();
    $("#elecComplaint").textContent = `"${f.c}"`;
    buildControls($("#elecQuizCtrls"), [{ name: "", items: groups(S, ep)[0].items.slice(1, 3) }], ep as unknown as Record<string, unknown>, "eq-", (id) => { if (id === "breaker" && ep.breaker) es.capDis = false; });
    const answers = [...new Set(ps.map((x) => x.ans))].filter((a) => a !== f.ans);
    const alt = f.accept ? shuffle(f.accept.filter((a) => answers.includes(a))).slice(0, 1) : [];
    const others = shuffle(answers.filter((a) => !alt.includes(a))).slice(0, 5 - alt.length);
    $("#elecChoices").innerHTML = shuffle([f.ans, ...alt, ...others]).map((a) => `<button type="button" class="choice">${a}</button>`).join("");
    $("#elecResult").hidden = true;
    $("#elecExplainCard").hidden = true;
    syncCtl();
  }

  $("#elecChoices").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest(".choice") as HTMLButtonElement | null;
    if (!b || !quiz || quiz.answered) return;
    quiz.answered = true;
    const chosen = b.textContent ?? "";
    const g = grade(quiz.f, chosen);
    const ok = g !== "wrong";
    [...$("#elecChoices").children].forEach((c) => {
      const cb = c as HTMLButtonElement;
      cb.disabled = true;
      if (cb.textContent === quiz!.f.ans) cb.classList.add("right");
      else if (cb === b) cb.classList.add(g === "direction" ? "right" : "wrong");
    });
    const st = quiz.strikes;
    const r = $("#elecResult");
    r.hidden = false;
    r.innerHTML = resultHtml(quiz.f, chosen, st);
    $("#elecExplainCard").hidden = false;
    ctx.log("Electrical", quiz.f.ans, ok, st);
  });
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
    $("#elecExplainCard").hidden = quizMode;
    if (quizMode) newQuiz();
    else { quiz = null; resetInto(ep, ELEC_DEFAULTS); es = initialElecState(es.strikes); fillSel(); syncCtl(); }
  });
  setSeg($("#elecSpeed"), "10");

  return section;
}
