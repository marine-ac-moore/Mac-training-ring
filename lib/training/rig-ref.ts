/** Refrigeration tab controller: controls, gauges, schematic animation, explanations and the mystery-fault quiz. */
import { REFRIGERANTS } from "./refrigerants";
import { CHILLER_DEFAULTS, REF_DEFAULTS, RESTART_DELAY, initialRefState, makeRefEngine, refModel, refStep, resetTrip, type RefEngine, type RefModelOut, type RefParams, type RefState } from "./ref-model";
import { REF_FAULTS, faultsFor, grade, resultHtml, type Fault, forKind } from "./faults";
import { REF_CASES } from "./cases";
import { refSpec } from "./sim-spec";
import { meterLabel, refSvg } from "./svg";
import { choiceBox } from "./quiz-ui";
import { StyleCache, bindPresets, buildControls, clamp, drawFins, f0, f1, listHtml, makeGauge, mountSvg, readingsRows, resetInto, segBind, setRow, setSeg, type ControlGroup, type Preset, type SvgMount } from "./rig-ui";
import type { SectionCtx } from "./rig-progress";
import type { RefKey, SystemKind, UnitModel, VoltageSpec } from "./types";
import type { ControlDef } from "./rig-ui";
import { bus } from "./control-bus";

export interface RefSection {
  speed: number;
  setUnit(unit: UnitModel, v: VoltageSpec): void;
  step(dt: number): void;
  render(dtReal: number): void;
  onShow(): void;
}

interface Words {
  returnLbl: string; flowLbl: string; blockLbl: string; sideName: string; supplyLbl: string; iceLbl: string; coil: string; air: string; sub: string; airLegend: string; min: number; max: number;
}

function words(kind: SystemKind): Words {
  if (kind === "chiller") {
    return { returnLbl: "Loop return water", flowLbl: "Loop pump flow", blockLbl: "Loop restriction (valves / air)", sideName: "Chilled-water side", supplyLbl: "Loop supply", iceLbl: "Evaporator freeze", coil: "brazed-plate evaporator", air: "loop flow", airLegend: "Loop water", min: 38, max: 70,
      sub: "Chiller module: seawater on one side, the boat's fresh-water loop on the other. The flow switch and freeze stat guard the brazed plate." };
  }
  if (kind === "dx") {
    return { returnLbl: "Cabin (return air)", flowLbl: "Air handler blower", blockLbl: "Filter / return blocked", sideName: "Air handler (remote)", supplyLbl: "Supply air", iceLbl: "Evaporator ice", coil: "evaporator", air: "airflow", airLegend: "Airflow", min: 55, max: 95,
      sub: "Split system: condensing unit in the engine room, evaporator in the cabin, TXV at the coil. The lineset is part of the charge." };
  }
  return { returnLbl: "Cabin (return air)", flowLbl: "Blower speed", blockLbl: "Filter / return blocked", sideName: "Air side", supplyLbl: "Supply air", iceLbl: "Indoor coil ice", coil: "indoor coil", air: "airflow", airLegend: "Airflow", min: 55, max: 95,
    sub: "Self-contained reverse-cycle unit, seawater-cooled. Change one thing at a time and watch the gauges respond." };
}

function refrigerantOptions(unit: UnitModel): [string, string][] {
  const keys: RefKey[] = [unit.refrigerant, "410A", "454B", "22"];
  const seen = new Set<RefKey>();
  return keys.filter((k) => (seen.has(k) ? false : (seen.add(k), true))).map((k) => [k, REFRIGERANTS[k].name]);
}

function groups(unit: UnitModel, w: Words): ControlGroup[] {
  const op: ControlGroup = { name: "Operation", items: [
    { id: "power", type: "toggle", label: "Unit power" },
    { id: "mode", type: "seg", label: "Mode", opts: [["cool", "Cool"], ["heat", "Heat"]] },
    { id: "refrig", type: "seg", label: "Refrigerant", opts: refrigerantOptions(unit) },
    { id: "cabin", type: "range", label: w.returnLbl, min: w.min, max: w.max, step: 1, unit: "°F" },
    { id: "sw", type: "range", label: "Seawater temp", min: 45, max: 95, step: 1, unit: "°F" },
    { id: "hold", type: "toggle", label: "Jumper safety switches (training only)" } ] };
  return [op,
    { name: w.sideName, items: [
      { id: "blower", type: "range", label: w.flowLbl, min: 0, max: 100, step: 5, unit: "%" },
      { id: "filter", type: "range", label: w.blockLbl, min: 0, max: 95, step: 5, unit: "%" } ] },
    { name: "Seawater side", items: [
      { id: "seacock", type: "toggle", label: "Seacock open" },
      { id: "airlock", type: "toggle", label: "Pump air-locked" },
      { id: "strainer", type: "range", label: "Strainer clogged", min: 0, max: 100, step: 5, unit: "%" },
      { id: "thruhull", type: "range", label: "Thru-hull / hose restricted", min: 0, max: 100, step: 5, unit: "%" },
      { id: "impeller", type: "range", label: "Impeller worn / pump tired", min: 0, max: 100, step: 5, unit: "%" },
      { id: "foul", type: "range", label: "Coil scale / growth", min: 0, max: 90, step: 5, unit: "%" } ] },
    { name: "Switches & safeties", items: [
      { id: "hpSwitch", type: "seg", label: "HP switch", opts: [["ok", "OK"], ["bad", "Trips early"], ["wireOff", "Wire off"]] },
      { id: "lpSwitch", type: "seg", label: "LP switch", opts: [["ok", "OK"], ["bad", "Trips early"]] },
      ...(unit.kind === "chiller" ? [{ id: "flowSwitchBad", type: "toggle", label: "Flow switch stuck open" } as ControlDef] : []) ] },
    { name: "Refrigerant", items: [
      { id: "charge", type: "range", label: "Charge (of nameplate)", min: 50, max: 150, step: 5, unit: "%" },
      { id: "restr", type: "range", label: "Restriction (drier / metering)", min: 0, max: 90, step: 5, unit: "%" },
      { id: "ncg", type: "range", label: "Air in system", min: 0, max: 100, step: 5, unit: "%" },
      { id: "metering", type: "seg", label: "Metering device", opts: [["captube", "Cap tube"], ["txv", "TXV"], ["eev", "EEV"], ["cpv", "CPV"]] },
      { id: "rvStuck", type: "toggle", label: "Reversing valve stuck in cool" } ] }];
}

function presets(kind: SystemKind): Preset[] {
  const common: Preset[] = [["Normal", {}], ["Overcharged", { charge: 135 }], ["Undercharged", { charge: 65 }], ["Clogged strainer", { strainer: 85 }], ["Worn impeller", { impeller: 75 }], ["Thru-hull restricted", { thruhull: 80 }], ["Pump air-locked", { airlock: true }], ["Seacock closed", { seacock: false }], ["Scaled coil", { foul: 65 }], ["Restriction", { restr: 65 }], ["Air in system", { ncg: 70 }], ["Bad HP switch", { hpSwitch: "bad" }], ["HP switch wire off", { hpSwitch: "wireOff" }], ["Bad LP switch", { lpSwitch: "bad" }]];
  if (kind === "chiller") return [...common, ["Loop pump off", { blower: 0 }], ["Air in loop", { filter: 70 }], ["Cold loop + low flow", { blower: 35, cabin: 44 }], ["Heat + cold water", { mode: "heat", sw: 48, cabin: 62 }]];
  return [...common, ["Blower off", { blower: 0 }], ["Dirty filter", { filter: 70 }], ["Heat + dirty filter", { mode: "heat", filter: 70, sw: 68, cabin: 64 }], ["Heat + cold water", { mode: "heat", sw: 48, cabin: 62 }], ["Stuck reversing valve", { mode: "heat", rvStuck: true, sw: 68, cabin: 64 }]];
}

const ROWS: [string, string][] = [["sst", "Evaporator sat. temp (LOW gauge)"], ["slt", "Suction line temp"], ["sh", "Superheat = SLT − SST"], ["sct", "Condensing sat. temp (HIGH gauge)"], ["llt", "Liquid line temp"], ["sc", "Subcooling = SCT − LLT"], ["dt", "Discharge line temp"], ["amps", "Compressor amps"], ["air", "Supply air"], ["ret", "Return air"], ["water", "Seawater"], ["ice", "Indoor coil ice"]];
const ROW_AIR = 8, ROW_RET = 9, ROW_ICE = 11;

export function createRefSection(ctx: SectionCtx): RefSection {
  const { $ } = ctx;
  let unit!: UnitModel, w = words("sc"), kind: SystemKind = "sc";
  const rp: RefParams = { ...REF_DEFAULTS };
  let defaults = REF_DEFAULTS;
  let eng!: RefEngine, rs!: RefState;
  let gLow: (p: number) => void = () => {}, gHigh: (p: number) => void = () => {};
  let syncCtl: () => void = () => {}, updChips: () => void = () => {};
  let svgMount: SvgMount | null = null;
  const sc = new StyleCache();
  let pipes: Record<string, SVGElement> = {}, flows: Record<string, SVGElement> = {};
  let explainT = 0;
  let quiz: { f: Fault<RefParams>; answered: boolean } | null = null;
  let lastQuizId = "";
  let quizMode = false;
  const section: RefSection = { speed: 10, setUnit, step, render, onShow: () => svgMount?.go() };

  readingsRows($("#rReadings"), ROWS, "rr-");

  function rebuildEngine(): void {
    eng = makeRefEngine(refSpec(unit, currentV), rp.refrig);
    const name = REFRIGERANTS[rp.refrig].name;
    gLow = makeGauge($("#gLow"), { max: 300, label: "LOW", color: "--low", band: [0, eng.LP_CUT], ref: name }, eng.satT);
    gHigh = makeGauge($("#gHigh"), { max: REFRIGERANTS[rp.refrig].gMax, label: "HIGH", color: "--hot", band: [eng.HP_CUT, REFRIGERANTS[rp.refrig].gMax], ref: name }, eng.satT);
    $("#refNote").textContent = `Sim values are teaching approximations scaled to the ${unit.model} (${f1(eng.spec.RLA)} A running). Switch cutouts here for ${name}: HP opens at ${eng.HP_CUT} psig, LP at ${eng.LP_CUT} psig (with delay). Real cutouts, charge targets and SH/SC targets vary by manufacturer: use the data plate and manual on the boat.`;
    if (rs) { rs.trip = null; const eq = eng.satP((rp.cabin + rp.sw) / 2); rs.d.suctP = eq; rs.d.headP = eq; }
  }

  let currentV!: VoltageSpec;

  function mounted(): void {
    sc.clear();
    pipes = { A: $("#pA"), B1: $("#pB1"), B2: $("#pB2"), C: $("#pC"), Dis: $("#pDis"), Suc: $("#pSuc") };
    flows = { A: $("#fA"), B1: $("#fB1"), B2: $("#fB2"), C: $("#fC"), Dis: $("#fDis"), Suc: $("#fSuc") };
    drawFins($("#fins"));
  }

  function setUnit(u: UnitModel, v: VoltageSpec): void {
    unit = u; currentV = v; kind = u.kind;
    w = words(kind);
    defaults = kind === "chiller" ? CHILLER_DEFAULTS : REF_DEFAULTS;
    resetInto(rp, defaults, { refrig: u.refrigerant, metering: u.metering });
    rebuildEngine();
    rs = initialRefState(rp, eng);
    $("#refSub").textContent = w.sub;
    $("#refAirLegend").textContent = w.airLegend;
    (ROWS[ROW_AIR] = ["air", w.supplyLbl]); (ROWS[ROW_RET] = ["ret", w.returnLbl]); (ROWS[ROW_ICE] = ["ice", w.iceLbl]);
    readingsRows($("#rReadings"), ROWS, "rr-");
    const tpl = refSvg(kind, u.metering);
    svgMount?.dispose();
    svgMount = mountSvg($("#refHost"), tpl.wide, tpl.tall, mounted);
    syncCtl = buildControls($("#refControls"), groups(u, w), rp as unknown as Record<string, unknown>, "r-", onBench);
    updChips = bindPresets($("#refPresets"), presets(kind), rp as unknown as Record<string, unknown>, defaults as unknown as Record<string, unknown>, ["power", "hold", "refrig", "demand", "fan", "metering"], () => { resetTrip(rs); if (bus.controls) bus.setState({ mode: rp.mode }); syncCtl(); });
    if (quizMode) newQuiz();
  }

  /** A bench switch was flipped: when the keypad runs the unit, the switch acts like pressing the keypad. */
  function onBench(id: string): void {
    if (bus.controls) {
      if (id === "power") bus.setState({ power: rp.power });
      if (id === "mode") bus.setState({ mode: rp.mode });
    }
    updChips();
  }

  function applyKeypad(): void {
    if (!bus.controls) {
      rp.demand = true;
      rp.fan = 100;
      // A keypad that cannot talk to the board leaves the unit dead in Practice. On a service call the bench power switch runs it regardless.
      if (bus.source === "keypad" && !bus.link.live && !bus.quiz) rp.power = false;
      return;
    }
    const d = bus.demand(rp.cabin);
    rp.power = bus.state.power;
    // On a service call the set point is not the puzzle: the unit calls whenever it is on
    rp.demand = bus.quiz ? bus.state.power && bus.state.mode !== "fan" && bus.state.enabled && !bus.state.locked : d.call;
    if (bus.state.power && bus.state.mode !== "fan") rp.mode = d.mode;
    rp.fan = bus.fanPercent();
  }

  function pushTelemetry(): void {
    const fault = rs.trip === "HPF" || rs.trip === "FRZ" ? "HPF" : rs.trip === "LPF" || rs.trip === "FLOW" ? "LPF" : null;
    const m = rs.m, d = rs.d;
    const flowOk = !m || (kind === "chiller" ? m.air >= 0.25 : m.water >= 0.4);
    bus.setTelemetry({ cabin: rp.cabin, running: rs.running, calling: rp.power && rp.demand, fault, trip: rs.trip, supply: d.supply, sw: rp.sw, waterOut: d.waterOut, suctP: d.suctP, headP: d.headP, amps: d.amps, flowOk, runSec: rs.t });
  }

  function step(dt: number): void {
    if (rp.refrig !== eng.refKey) rebuildEngine();
    rs.lockoutAfter = bus.link.boardId === "twlc" ? 3 : 4;
    if (bus.faultAck) {
      // Keypad cleared the fault (TWLC Enter): the board restarts after its reset time; the cause is still there.
      bus.faultAck = false;
      if (rs.trip && rs.trip !== "OL") { resetTrip(rs); pushTelemetry(); }
    }
    applyKeypad();
    refStep(rs, rp, eng, dt);
  }

  function statusText(m: RefModelOut): [string, string] {
    const d = rs.d;
    if (rs.failed) return ["Compressor failed", "crit"];
    if (!rp.power) return ["Off", "off"];
    if (rs.trip && rs.trip !== "OL") {
      const name = rs.trip === "FRZ" ? "FREEZE" : rs.trip;
      if (rs.locked) return [`Lockout · ${name} · ${rs.faults} faults in a row`, "crit"];
      const closed = rs.restartT < RESTART_DELAY;
      return [`${name} fault ${rs.faults} of ${rs.lockoutAfter} · ${closed ? `switch closed, restart in ${f0(rs.restartT)} s` : "waiting for the switch to close"}`, "crit"];
    }
    if (rs.trip === "OL") return ["Thermal overload", "warn"];
    if (rp.hpSwitch === "wireOff") return ["Calling · compressor off", "crit"];
    if (bus.controls && bus.state.locked) return ["Locked out at the control · call for service", "crit"];
    if (bus.controls && !bus.state.enabled) return ["Stage disabled at the control", "crit"];
    if (!rp.demand) return ["On · satisfied, compressor off", "ok"];
    return [`Running · ${rp.mode === "cool" ? "Cool" : "Heat"}`, m.flood > 0.05 || d.headP > 400 || d.suctP < 70 ? "warn" : "ok"];
  }

  function renderReadings(m: RefModelOut, run: boolean, SH: number, SC: number): void {
    const d = rs.d, RLA = eng.spec.RLA;
    const SST = eng.satT(d.suctP), SCT = eng.satT(d.headP), glide = rp.refrig === "407C";
    setRow($, "rr-sst", `${f0(SST)} °F`, `${f0(d.suctP)} psig on the PT chart${glide ? " (dew point)" : ""}`, run ? (SST < 32 ? "warn" : "good") : "");
    setRow($, "rr-slt", `${f0(d.slT)} °F`, "Clamp probe on the suction line at the compressor", run ? "good" : "");
    setRow($, "rr-sh", run ? `${f0(SH)} °F` : "—", `${f0(d.slT)} − ${f0(SST)}`, !run ? "" : SH < 4 ? "crit" : SH > 25 ? "warn" : SH < 7 ? "warn" : "good");
    setRow($, "rr-sct", `${f0(SCT)} °F`, `${f0(d.headP)} psig on the PT chart${glide ? " (bubble point)" : ""}`, run ? (SCT > 130 ? "warn" : "good") : "");
    setRow($, "rr-llt", `${f0(d.llT)} °F`, "Clamp probe on the liquid line leaving the condenser", run ? "good" : "");
    setRow($, "rr-sc", run ? `${f0(SC)} °F` : "—", `${f0(SCT)} − ${f0(d.llT)}`, !run ? "" : SC < 3 || SC > 22 ? "warn" : "good");
    setRow($, "rr-dt", `${f0(d.dischT)} °F`, "Oil starts to break down above ~225 °F", d.dischT > 250 ? "crit" : d.dischT > 225 ? "warn" : run ? "good" : "");
    setRow($, "rr-amps", `${f1(d.amps)} A`, `RLA ${f1(RLA)} A${eng.spec.variable ? " at full speed" : ""}`, !run ? "" : d.amps > RLA * 1.25 ? "crit" : d.amps > RLA * 1.08 ? "warn" : d.amps < RLA * 0.75 ? "warn" : "good");
    const dT = d.supply - rp.cabin, noAir = m.airEff < 0.03 && rp.power;
    const coolOk = kind === "chiller" ? -dT >= 6 : -dT >= 12;
    const airState = !run ? "" : noAir ? "crit" : m.eff === "cool" && rp.mode === "cool" ? (coolOk ? "good" : "warn") : rp.mode === "heat" ? (dT < 12 ? "warn" : "good") : "good";
    const dTxt = `ΔT ${dT > 0 ? "+" : ""}${f0(dT)} °F`;
    const target = kind === "chiller" ? (rp.mode === "cool" ? "−6 to −10" : "+6 to +10") : rp.mode === "cool" ? "−12 to −20" : "+12 to +20";
    setRow($, "rr-air", noAir ? `No ${w.air}` : `${f0(d.supply)} °F`, kind === "chiller" ? "Leaving the chiller" : "Probe in the supply grille", airState);
    setRow($, "rr-ret", `${f0(rp.cabin)} °F`, noAir ? (kind === "chiller" ? "No loop flow to compare" : "No airflow to compare") : `${dTxt} supply minus return · target ${target}`, airState);
    const flowing = run && m.water > 0.02;
    setRow($, "rr-water", `${run ? f1(m.gpm) : "0.0"} GPM`, flowing ? `In ${rp.sw} °F · Out ${f0(d.waterOut)} °F` : run ? "No flow at overboard" : "Pump off", !run ? "" : m.water < 0.4 ? "crit" : m.water < 0.75 ? "warn" : "good");
    setRow($, "rr-ice", `${f0(rs.ice * 100)}%`, rs.ice > 0.05 ? (kind === "chiller" ? "Water freezing in the plate" : "Ice blocking airflow") : "Coil clear", rs.ice > 0.4 ? "crit" : rs.ice > 0.1 ? "warn" : run ? "good" : "");
    const h = rs.health;
    $("#hVal").textContent = `${f0(h)}%`;
    const hb = $("#hBar");
    hb.style.width = `${h}%`;
    hb.style.background = h > 70 ? "var(--ok)" : h > 35 ? "var(--warn)" : "var(--crit)";
  }

  function renderStatus(m: RefModelOut): void {
    const [base, cls] = statusText(m);
    let txt = base;
    if (rs.trip && rs.tripInfo && rs.trip !== "OL") {
      const ti = rs.tripInfo, tt = Math.floor(ti.t);
      const psi = ti.c === "HPF" ? ti.head : ti.suct;
      txt += ti.c === "FLOW" || ti.c === "FRZ" ? ` · at ${Math.floor(tt / 60)}:${String(tt % 60).padStart(2, "0")} run time` : ` · opened at ${f0(psi)} psig, ${Math.floor(tt / 60)}:${String(tt % 60).padStart(2, "0")} run time`;
    }
    const st = $("#rStatus");
    st.textContent = txt;
    st.className = `pill ${cls}`;
    const rd = $("#rDisp"), code = rs.trip && rs.trip !== "OL" ? rs.trip : "";
    rd.textContent = !rp.power ? "" : rs.failed ? "---" : code || String(rp.cabin);
    rd.classList.toggle("blink", !!code);
    const t = Math.floor(rs.t), hh = Math.floor(t / 3600), mm = Math.floor(t / 60) % 60, ss = t % 60;
    $("#rClock").textContent = `Run time ${hh ? `${hh}:` : ""}${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  }

  function renderSvg(m: RefModelOut, run: boolean): void {
    if (!pipes.A || !pipes.A.isConnected) return;
    const d = rs.d, heat = m.eff === "heat", flood = run && m.flood > 0.05;
    const col: Record<string, string> | null = run ? { Dis: "var(--hot)", Suc: flood ? "var(--mix)" : "var(--low)", A: heat ? (flood ? "var(--mix)" : "var(--low)") : "var(--hot)", C: heat ? "var(--hot)" : flood ? "var(--mix)" : "var(--low)", B1: heat ? "var(--mix)" : "var(--liq)", B2: heat ? "var(--liq)" : "var(--mix)" } : null;
    const dur = run ? `${(1.7 / (0.35 + 0.65 * Math.max(m.Q, 0.05))).toFixed(2)}s` : "1s";
    for (const kk in pipes) {
      sc.set(pipes[kk], "stroke", col ? col[kk] : "var(--pipe)");
      sc.set(flows[kk], "animationPlayState", run ? "running" : "paused");
      sc.set(flows[kk], "animationDuration", dur);
      sc.set(flows[kk], "opacity", run ? ".85" : "0");
      sc.set(flows[kk], "animationDirection", heat && ["A", "B1", "B2", "C"].includes(kk) ? "reverse" : "normal");
    }
    const frost = run && d.slT < 32;
    ["Suc", heat ? "A" : "C"].forEach((k) => pipes[k].classList.toggle("frost", frost));
    pipes[heat ? "C" : "A"].classList.remove("frost");
    $("#drops").setAttribute("opacity", flood ? String(clamp(m.flood * 1.5, 0.4, 1)) : "0");
    $("#evapIce").setAttribute("opacity", String(rs.ice * 0.85));
    const ffe = $("#filterFill"), fh = (rp.filter / 100) * +(ffe.dataset.h ?? 0);
    ffe.setAttribute("y", String(+(ffe.dataset.b ?? 0) - fh));
    ffe.setAttribute("height", String(fh));
    $("#thruFill").setAttribute("opacity", String(rp.thruhull / 100));
    const sfe = $("#strainerFill"), sh = (rp.strainer / 100) * +(sfe.dataset.h ?? 0);
    sfe.setAttribute("y", String(+(sfe.dataset.b ?? 0) - sh));
    sfe.setAttribute("height", String(sh));
    $("#seacockH").setAttribute("transform", rp.seacock ? "rotate(0)" : "rotate(90)");
    const hm = rp.mode === "heat";
    $("#swTitle").textContent = hm ? "Seawater coil" : "Condenser";
    $("#swRole").textContent = hm ? "Acts as evaporator in heat" : "Seawater coil";
    $("#inTitle").textContent = kind === "chiller" ? "Brazed plate" : hm ? "Indoor coil" : "Evaporator";
    $("#inRole").textContent = hm ? "Acts as condenser in heat" : kind === "chiller" ? "Chills the loop" : "Indoor coil";
    const af = $("#airFlow"), aOn = rp.power && m.airEff > 0.03;
    sc.set(af, "opacity", aOn ? "1" : "0");
    sc.set(af, "animationDuration", `${(0.9 / Math.max(m.airEff, 0.08)).toFixed(2)}s`);
    sc.set(af, "animationPlayState", aOn ? "running" : "paused");
    const noAir = m.airEff < 0.03 && rp.power;
    $("#supplyTxt").textContent = noAir ? `${w.supplyLbl}: none` : `${w.supplyLbl} ${f0(d.supply)}°F`;
    $("#returnTxt").textContent = `${f0(rp.cabin)}°F`;
    const bl = $("#blades"), speed = (rp.blower / 100) * (rp.fan / 100), bOn = rp.power && speed > 0;
    sc.set(bl, "animationPlayState", bOn ? "running" : "paused");
    sc.set(bl, "animationDuration", `${(0.5 / Math.max(speed, 0.05)).toFixed(2)}s`);
    $("#blowerTxt").textContent = !rp.power || speed <= 0 ? `${w.flowLbl === "Blower speed" ? "Blower" : w.flowLbl.replace(/ speed| flow/i, "")} off` : `${kind === "chiller" ? "Circ pump" : "Blower"} ${f0(speed * 100)}%${rp.fan < 100 ? ` (fan ${f0(rp.fan)}%)` : speed >= 0.99 ? " full" : ""}`;
    // seawater: the whole circuit moves the same GPM, but the restriction is where it chokes:
    // water before a clogged strainer still arrives at full speed, a choked thru-hull slows everything.
    const pi = $("#pumpImp"), wUp = (rp.seacock ? 1 : 0) * (rp.airlock ? 0 : 1) * (1 - rp.thruhull / 100);
    sc.set(pi, "animationPlayState", run ? "running" : "paused");
    sc.set(pi, "animationDuration", rp.airlock ? ".25s" : ".6s");
    sc.set(pi, "strokeDasharray", rp.impeller > 40 ? "3 3" : "none");
    sc.set(pi, "opacity", rp.impeller > 40 ? ".55" : "1");
    $("#bubbles").setAttribute("opacity", rp.airlock && run ? "1" : "0");
    const wOn = run && m.water > 0.02;
    ([["wdash1", wUp], ["wdash2", m.water], ["wdash3", m.water]] as [string, number][]).forEach(([id, frac]) => {
      const wd = $(`#${id}`), on = run && frac > 0.02 && m.water > 0.02;
      sc.set(wd, "animationPlayState", on ? "running" : "paused");
      sc.set(wd, "opacity", on ? ".8" : "0");
      sc.set(wd, "animationDuration", `${(1 / Math.max(frac, 0.1)).toFixed(2)}s`);
    });
    $("#pumpTxt").textContent = !run ? "Off" : `${f1(m.gpm)} of ${f1(eng.spec.pumpGpm)} GPM${rp.impeller > 20 ? ` · impeller ${f0(rp.impeller)}% worn` : ""}`;
    $("#overTxt").textContent = run ? (wOn ? (m.water < 0.5 ? "weak stream" : "good stream") : "NO STREAM") : "";
    // metering device and restriction
    $("#meterTxt").textContent = meterLabel(rp.metering);
    const r = rp.restr / 100, md = $("#meterDev");
    sc.set(md, "stroke", r > 0.2 ? "var(--warn)" : "var(--ink)");
    sc.set(md, "strokeDasharray", r > 0.5 ? "4 3" : "none");
    $("#drierFill").setAttribute("opacity", String(r * 0.9));
    $("#restrTxt").textContent = run && r > 0.1 ? `ΔT across drier ${f0(r * 40)} °F` : "";
    // line temperatures where you would clamp a probe
    $("#tDis").textContent = run ? `Discharge ${f0(d.dischT)}°F` : "";
    $("#tSuc").textContent = run ? `Suction ${f0(d.slT)}°F` : "";
    $("#tLiq").textContent = run ? `Liquid ${f0(d.llT)}°F` : "";
    $("#tEvap").textContent = run ? `Evap sat ${f0(eng.satT(d.suctP))}°F` : "";
    // seawater: same GPM everywhere in a series circuit; what changes along the way is the temperature
    const gpm = !run ? "" : wOn ? `${f1(m.gpm)} GPM` : "0 GPM";
    $("#tSwIn").textContent = run ? `Sea ${f0(rp.sw)}°F · ${gpm}` : "";
    $("#tStr").textContent = run ? gpm : "";
    $("#tPump").textContent = run ? `${f0(rp.sw)}°F · ${gpm}` : "";
    $("#tSwOut").textContent = run ? (wOn ? `Out ${f0(d.waterOut)}°F · ${gpm}` : "no flow") : "";
    $("#compG").classList.toggle("shake", run);
    $("#compBody").style.stroke = rs.failed ? "var(--crit)" : d.dischT > 225 ? "var(--warn)" : "var(--ink)";
    $("#compState").textContent = rs.failed ? "Failed: broken valves / bearings" : !rp.power ? "Off" : rs.trip ? (rs.trip === "OL" ? "Off on internal overload" : rs.locked ? `Off: ${rs.trip} lockout` : `Off: ${rs.trip}, restart pending`) : rp.hpSwitch === "wireOff" ? "Off: no call (HP switch circuit open)" : !rp.demand ? (bus.controls && !bus.state.enabled ? "Off: stage disabled at the control" : "Off: thermostat satisfied") : !run ? "Off" : flood ? "Running, slugging liquid" : "Running";
  }

  function render(dtReal: number): void {
    const linkNote = $("#refQuizLink");
    const showNote = quizMode && bus.source === "keypad" && !bus.link.live;
    if (linkNote.hidden === showNote) linkNote.hidden = !showNote;
    const d = rs.d, m = rs.m ?? refModel(rp, rs.ice, eng), run = rs.running;
    gLow(d.suctP);
    gHigh(d.headP);
    const SH = d.slT - eng.satT(d.suctP), SC = eng.satT(d.headP) - d.llT;
    renderReadings(m, run, SH, SC);
    renderStatus(m);
    renderSvg(m, run);
    pushTelemetry();
    explainT -= dtReal;
    if (explainT <= 0) { explainT = 0.35; explain(m, SH, SC); syncCtl(); }
  }

  function explainTrips(add: (l: string, t: string) => void): void {
    const d = rs.d;
    if (rs.failed) add("crit", "Compressor is destroyed. Liquid slugging and/or overheating broke the valves or washed out the bearings. On the boat: confirm with a locked-rotor / megger test, replace compressor and filter-drier, evacuate to 500 microns, weigh in the charge, and fix the original cause.");
    if (rp.power && !rp.demand && !rs.trip) add("info", `Set point ${bus.state.setpoint} °F reached: the keypad is satisfied, compressor off, blower per the fan setting. Pressures drift toward equalized. Raise the cabin temperature or lower the set point to get a call.`);
    if (rp.power && rp.hpSwitch === "wireOff" && !rs.failed) add("info", "Compressor is not being called, so pressures sit at the equalized value for the ambient. Compare with the display: it says COOL.");
    if (!rp.power) add("info", "Unit is off. Pressures equalize toward the saturation pressure of the surrounding temperature. A reading like this on a running unit means the compressor isn't pumping.");
    if (rs.trip === "HPF" && rp.hpSwitch === "bad") add("crit", `HPF lockout, but the head was only ${f0(rs.tripInfo?.head ?? 0)} psig when it tripped: nowhere near ${eng.HP_CUT}. Pressures are honest; the switch or its push-on connections are not. Check the fittings at the switch and the board before you condemn anything on the refrigerant side.`);
    else if (rs.trip === "HPF") add("crit", rs.locked ? `High-pressure switch opened at ${eng.HP_CUT} psig ${rs.faults} times in a row: the board has locked out. It closes again below ${eng.HP_IN} psig, but the board won't restart until you reset it. Fix the cause first.` : `High-pressure switch opened at ${eng.HP_CUT} psig (${REFRIGERANTS[rp.refrig].name}). It resets itself below ${eng.HP_IN} psig; the board then waits ${RESTART_DELAY} s and tries again. Fault ${rs.faults} of ${rs.lockoutAfter} before lock-out.`);
    if (rs.trip === "LPF" && rp.lpSwitch === "bad") add("crit", `Immediate LPF with ${f0(rs.tripInfo?.suct ?? 0)} psig on the suction gauge: the charge is fine, the low-pressure switch is lying. Replace the switch.`);
    if (rs.trip === "FLOW" && rp.flowSwitchBad) add("crit", "FLOW fault with a full loop and the circ pump running: the flow switch itself is stuck open or its paddle is fouled. Replace it; also confirm the board is getting full voltage, a chiller on 120 V will throw odd faults.");
    if (rp.power && rp.hpSwitch === "wireOff") add("crit", "Display says cooling, blower runs, but the compressor never starts: the high-pressure switch wire is off, so the board thinks the switch is open. Pull the cover and check the push-on fittings at the switch.");
    if (rs.trip === "LPF" && rp.lpSwitch !== "bad") add("crit", rs.locked ? `Low-pressure switch open below ${eng.LP_CUT} psig for ${eng.LP_DELAY} s, ${rs.faults} times in a row: locked out. Find the leak, the restriction or the airflow problem before you reset.` : `Low-pressure switch opened below ${eng.LP_CUT} psig and stayed open ${eng.LP_DELAY} s. It closes again above ${eng.LP_IN} psig and the board retries after ${RESTART_DELAY} s. Fault ${rs.faults} of ${rs.lockoutAfter}.`);
    if (rs.trip === "OL") add("warn", "Compressor shut off on its internal overload from running too hot. It resets on its own once the shell cools.");
    if (rs.trip === "FLOW" && !rp.flowSwitchBad) add("crit", "Flow switch is open: not enough chilled water moving through the brazed plate, so the control refuses to run the compressor. Check the loop pump, its breaker and relay, then air and closed valves in the loop.");
    if (rs.trip === "FRZ") add("crit", "Freeze protection opened: leaving water headed for 32 °F. A frozen brazed plate splits. Low loop flow or a loop that is already too cold is the cause, not the stat.");
    if (rp.hold && rs.running) {
      if (d.headP > eng.HP_CUT) add("crit", `Head is ${f0(d.headP)} psig. A real unit locks out on HPF at ${eng.HP_CUT} psig. The switch is jumpered here so the fault stays visible. Never jumper a safety on a boat.`);
      if (d.suctP < eng.LP_CUT) add("crit", `Suction is ${f0(d.suctP)} psig. A real unit would lock out on LPF. The switch is jumpered here so the fault stays visible.`);
      if (d.dischT > 265) add("crit", "The compressor is hot enough that its internal overload would open. That is bypassed here, so the damage keeps adding up.");
    }
  }

  function explainRunning(m: RefModelOut, SH: number, add: (l: string, t: string) => void): void {
    const d = rs.d, heat = m.eff === "heat", chiller = kind === "chiller";
    if (!heat && m.SST < (chiller ? 30 : 32)) add("crit", chiller ? `Evaporator saturation is ${f0(m.SST)}°F. Water in the brazed plate is at freezing. Low loop flow or a loop return that is already cold does this.` : `Evaporator saturation is ${f0(m.SST)}°F, below freezing. Condensate freezes on the coil, ice blocks more air, and suction drops further. It feeds on itself.`);
    if (rs.ice > 0.08) add("warn", chiller ? `Brazed plate is ${f0(rs.ice * 100)}% frozen. Flow drops further as ice forms.` : `Indoor coil is ${f0(rs.ice * 100)}% iced. On the boat you'd see frost on the suction line and water pouring out when it thaws.`);
    if (m.flood > 0.05) add("crit", `Superheat is about ${f0(Math.max(0, SH))}°F: liquid refrigerant is leaving the evaporator and reaching the compressor (floodback). Liquid doesn't compress. It washes oil off the bearings and can break valves. Compressor health is dropping.`);
    if (m.over > 0.08) add("warn", `Overcharged ${f0(m.over * 100)}%. Extra refrigerant backs up as liquid in the condenser: high subcooling, high head, higher amps${eng.spec.metering === "captube" ? ", and low superheat" : ". With a TXV the superheat holds, so subcooling and head are your tell"}.`);
    if (m.under > 0.08) add("warn", `Undercharged ${f0(m.under * 100)}%. The evaporator is starved: low suction, ${eng.spec.metering === "captube" ? "high superheat" : "superheat climbs once the TXV runs out of liquid"}, low subcooling, low amps, poor cooling. Find and fix the leak before adding refrigerant.`);
    if (m.r > 0.15) add("warn", "Restriction: low suction and high superheat like a low charge, but subcooling is high because liquid stacks up behind the restriction. That's how you tell them apart. Feel for a temperature drop across the drier or metering device inlet.");
    if (rp.ncg > 10) add("warn", `Air in the system adds about ${f0((rp.ncg / 100) * 130)} psi to the head that the seawater temperature doesn't explain. Recover, pull a vacuum to 500 microns, and weigh in a fresh charge.`);
    if (m.water < 0.98) {
      const why: string[] = [];
      if (!rp.seacock) why.push("the seacock is closed");
      if (rp.airlock) why.push("the pump is air-locked (impeller spins, no water moves; bleed it and make sure the pump sits below the waterline)");
      if (rp.strainer > 0) why.push(`the strainer is ${rp.strainer}% blocked`);
      if (rp.thruhull > 0) why.push(`the thru-hull or inlet hose is ${rp.thruhull}% restricted (shells, growth, mud)`);
      if (rp.impeller > 0) why.push(`the impeller is ${rp.impeller}% worn (pump spins, moves little water)`);
      add(m.water < 0.5 ? "crit" : "warn", `Seawater flow is ${f1(m.gpm)} GPM because ${why.join(" and ")}. ${heat ? "In heat mode the seawater coil is the evaporator, so low flow drops suction pressure." : "The condenser can't reject heat, so head pressure climbs toward the HP switch. Always check the overboard stream first."}`);
    }
    if (rp.foul > 10) add("warn", "Scale or growth on the seawater coil insulates it. Water flow looks fine, but the refrigerant has to run hotter to push the same heat through, so head pressure is high. Acid-flush the coil.");
    if (heat && m.SST < 28) add("crit", `Seawater coil is at ${f0(m.SST)}°F in heat mode. Water inside it can freeze and crack the coil.`);
    if (heat && rp.sw < 55) add("info", `Seawater is ${rp.sw}°F. Reverse-cycle heat pulls heat out of the seawater, so capacity falls off as the water gets cold.`);
    if (d.dischT > 225) add("warn", `Discharge line ${f0(d.dischT)}°F. Above about 225°F oil starts breaking down and valves carbon up.`);
    if (d.headP > 400 && !rs.trip) add("warn", `Head at ${f0(d.headP)} psig, close to the ${eng.HP_CUT} psig HP cutout.`);
  }

  function explain(m: RefModelOut, SH: number, SC: number): void {
    const L: [string, string][] = [];
    const add = (l: string, t: string): void => { L.push([l, t]); };
    explainTrips(add);
    if (rp.mode === "heat" && rp.rvStuck) add("crit", "Heat selected, but the unit is still in the cooling cycle: the reversing valve did not shift. Supply is colder than return. Check for voltage at the RV solenoid coil, then coil resistance, then whether the valve itself is stuck.");
    if (rp.power) {
      if (m.air < 0.03) add("crit", kind === "chiller" ? "No chilled water moving through the plate. The flow switch should stop the compressor; if it doesn't, the plate freezes in minutes." : `No air moving across the ${w.coil}. In cool mode the coil can't pick up heat, so suction drops, the coil freezes, and liquid comes back to the compressor.`);
      else if (m.air < 0.6) add("warn", `${kind === "chiller" ? "Loop flow" : "Indoor airflow"} is ${f0(m.air * 100)}% of normal.${m.eff === "heat" ? " In heat mode this side is the condenser, so low flow drives head pressure up." : kind === "chiller" ? " Less water through the plate means a colder plate and a freeze trip coming." : " A dirty filter is the most common cause of a frozen coil in cool and HPF in heat."}`);
    }
    if (rs.running) explainRunning(m, SH, add);
    if (rs.running && eng.spec.variable) add("info", "Variable-speed compressor: at part load the amps and pressures run well below these full-speed numbers. Compare against the display's demand %, not just the plate.");
    if (!L.length && rs.running) add("ok", `Normal operation. Suction ${f0(rs.d.suctP)} psig (${f0(eng.satT(rs.d.suctP))}°F), head ${f0(rs.d.headP)} psig (${f0(eng.satT(rs.d.headP))}°F), superheat ${f0(SH)}°F, subcooling ${f0(SC)}°F, ${f1(rs.d.amps)} A. Learn what normal looks like on this unit before you go hunting.`);
    const info = REFRIGERANTS[rp.refrig].info;
    if (info) add("info", info);
    if (rs.health < 100 && !rs.failed) add(rs.health < 40 ? "crit" : "warn", `Compressor health ${f0(rs.health)}%. Damage doesn't heal. Use "New compressor" to start over.`);
    updChips();
    listHtml($("#rExplain"), L);
  }

  /* ---- quiz ---- */
  const pool = (): Fault<RefParams>[] => [...faultsFor(REF_FAULTS, kind), ...faultsFor(REF_CASES, kind)];

  function newQuiz(): void {
    const ps = pool().filter((x) => x.id !== lastQuizId);
    const f = forKind(ps[Math.floor(Math.random() * ps.length)], kind);
    lastQuizId = f.id;
    quiz = { f, answered: false };
    resetInto(rp, defaults, { refrig: rp.refrig, metering: rp.metering }, f.set, { power: false, hold: false });
    rs = initialRefState(rp, eng);
    // the keypad starts the call switched off, in the mode the boat was in
    bus.setState({ power: false, mode: rp.mode, enabled: true, locked: false });
    $("#refComplaint").textContent = `"${f.c}"`;
    buildControls($("#refQuizCtrls"), [{ name: "", items: groups(unit, w)[0].items.slice(0, 3) }], rp as unknown as Record<string, unknown>, "rq-", onBench);
    choices.show(f, pool());
    $("#refResult").hidden = true;
    $("#refExplainCard").hidden = true;
    syncCtl();
  }

  const choices = choiceBox<RefParams>($("#refChoices"), (f, picks) => {
    if (!quiz || quiz.answered) return;
    quiz.answered = true;
    const ok = grade(f, picks) !== "wrong";
    const r = $("#refResult");
    r.hidden = false;
    r.innerHTML = resultHtml(f, picks);
    $("#refExplainCard").hidden = false;
    ctx.log("Refrigeration", f.ans, ok, 0);
  });
  $("#refNewQ").addEventListener("click", newQuiz);
  $("#refQReset").addEventListener("click", () => resetTrip(rs));
  $("#refReset").addEventListener("click", () => resetTrip(rs));
  $("#refNew").addEventListener("click", () => { rs = initialRefState(rp, eng); });
  segBind($("#refSpeed"), (v) => { section.speed = +v; });
  segBind($("#refModeSeg"), (m) => {
    quizMode = m === "quiz";
    bus.quiz = quizMode;
    $("#refCtrlCard").hidden = quizMode;
    $("#refQuizCard").hidden = !quizMode;
    $("#refExplainCard").hidden = quizMode;
    if (quizMode) newQuiz();
    else { quiz = null; resetInto(rp, defaults, { refrig: rp.refrig, metering: rp.metering }); rs = initialRefState(rp, eng); syncCtl(); }
  });
  setSeg($("#refSpeed"), "10");

  return section;
}
