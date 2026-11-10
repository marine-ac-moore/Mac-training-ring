/** Water-side tab controller for chilled-water air handlers. */
import { CWAH_DEFAULTS, cwahModel, cwahStep, initialCwahState, type CwahOut, type CwahParams, type CwahSpec, type CwahState } from "./cwah-model";
import { CWAH_FAULTS, faultsFor, grade, resultHtml, type Fault } from "./faults";
import { CWAH_CASES } from "./cases";
import { cwahSvg } from "./svg";
import { StyleCache, bindPresets, buildControls, drawFins, f0, f1, listHtml, readingsRows, resetInto, segBind, setRow, setSeg, shuffle, type ControlGroup, type Preset } from "./rig-ui";
import type { SectionCtx } from "./rig-progress";
import type { UnitModel } from "./types";

export interface CwahSection {
  speed: number;
  setUnit(unit: UnitModel): void;
  step(dt: number): void;
  render(dtReal: number): void;
  onShow(): void;
}

const GROUPS: ControlGroup[] = [
  { name: "Operation", items: [
    { id: "power", type: "toggle", label: "Air handler power" },
    { id: "call", type: "toggle", label: "Thermostat calling" },
    { id: "mode", type: "seg", label: "Loop mode", opts: [["cool", "Chilled"], ["heat", "Heated"]] },
    { id: "cabin", type: "range", label: "Cabin (return air)", min: 55, max: 95, step: 1, unit: "°F" },
    { id: "cwIn", type: "range", label: "Loop water arriving", min: 38, max: 120, step: 1, unit: "°F" } ] },
  { name: "Water side", items: [
    { id: "flow", type: "range", label: "Loop flow to this handler", min: 0, max: 100, step: 5, unit: "%" },
    { id: "valve", type: "seg", label: "Water valve", opts: [["auto", "Auto"], ["open", "Stuck open"], ["closed", "Stuck closed"]] },
    { id: "airBound", type: "toggle", label: "Air trapped in coil" } ] },
  { name: "Air side", items: [
    { id: "blower", type: "range", label: "Blower speed", min: 0, max: 100, step: 5, unit: "%" },
    { id: "filter", type: "range", label: "Filter / return blocked", min: 0, max: 95, step: 5, unit: "%" },
    { id: "drainClog", type: "range", label: "Condensate drain blocked", min: 0, max: 100, step: 10, unit: "%" } ] },
];

const PRESETS: Preset[] = [["Normal", {}], ["Valve stuck closed", { valve: "closed" }], ["Air in coil", { airBound: true }], ["Dirty filter", { filter: 80 }], ["Warm loop", { cwIn: 58 }], ["Low flow", { flow: 35 }], ["Blower off", { blower: 0 }], ["Drain blocked", { drainClog: 90 }], ["Heat mode", { mode: "heat", cwIn: 105, cabin: 64 }]];

const ROWS: [string, string][] = [["sa", "Supply air"], ["wi", "Water in"], ["wo", "Water out"], ["gpm", "Loop flow here"], ["cfm", "Airflow"], ["cond", "Condensate"]];

export function createCwahSection(ctx: SectionCtx): CwahSection {
  const { $ } = ctx;
  let unit!: UnitModel, spec: CwahSpec = { loopGpm: 3, cfm: 400 };
  const cp: CwahParams = { ...CWAH_DEFAULTS };
  let cs: CwahState = initialCwahState(cp);
  let m: CwahOut = cwahModel(cp, spec);
  let syncCtl: () => void = () => {}, updChips: () => void = () => {};
  const sc = new StyleCache();
  let explainT = 0;
  let quiz: { f: Fault<CwahParams>; answered: boolean } | null = null;
  let lastQuizId = "";
  let quizMode = false;
  const section: CwahSection = { speed: 10, setUnit, step, render, onShow: () => {} };

  readingsRows($("#cwReadings"), ROWS, "cw-");
  $("#cwHost").innerHTML = cwahSvg();
  drawFins($("#cwFins"));

  function setUnit(u: UnitModel): void {
    unit = u;
    spec = { loopGpm: u.loopGpm ?? 3, cfm: Math.round((u.btu / 1000) * 32) };
    resetInto(cp, CWAH_DEFAULTS);
    cs = initialCwahState(cp);
    syncCtl = buildControls($("#cwControls"), GROUPS, cp as unknown as Record<string, unknown>, "cw-", () => updChips());
    updChips = bindPresets($("#cwPresets"), PRESETS, cp as unknown as Record<string, unknown>, CWAH_DEFAULTS as unknown as Record<string, unknown>, ["power"], () => syncCtl());
    if (quizMode) newQuiz();
  }

  function step(dt: number): void { m = cwahStep(cs, cp, spec, dt); }

  function render(dtReal: number): void {
    const d = cs.d, on = cp.power, cool = cp.mode === "cool";
    const dT = d.supply - cp.cabin;
    const noAir = on && m.airEff < 0.03;
    setRow($, "cw-sa", noAir ? "No airflow" : `${f0(d.supply)} °F`, `Return ${cp.cabin} °F · ΔT ${dT > 0 ? "+" : ""}${f0(dT)} °F`, !on ? "" : noAir ? "crit" : cool ? (-dT >= 15 ? "good" : -dT >= 8 ? "warn" : "crit") : dT >= 12 ? "good" : "warn");
    setRow($, "cw-wi", `${cp.cwIn} °F`, cool ? (cp.cwIn > 50 ? "Warm for a chilled loop (design 42–48 °F)" : "Loop supply") : "Heated loop", !on ? "" : cool && cp.cwIn > 50 ? "warn" : "good");
    const wdT = d.waterOut - cp.cwIn;
    setRow($, "cw-wo", m.flowEff > 0.02 ? `${f0(d.waterOut)} °F` : "—", m.flowEff > 0.02 ? `Water ΔT ${wdT > 0 ? "+" : ""}${f0(wdT)} °F (design about 8–10)` : "No flow through coil", !on ? "" : m.flowEff < 0.02 ? "crit" : Math.abs(wdT) > 16 ? "warn" : "good");
    setRow($, "cw-gpm", `${f1(m.gpm)} GPM`, `Design ${f1(spec.loopGpm)} GPM · valve ${m.valveOpen ? "open" : "closed"}${cp.airBound ? " · air bound" : ""}`, !on ? "" : m.flowEff < 0.3 ? "crit" : m.flowEff < 0.75 ? "warn" : "good");
    setRow($, "cw-cfm", `${f0(m.cfm)} cfm`, `Design ${spec.cfm} cfm`, !on ? "" : m.airEff < 0.3 ? "crit" : m.airEff < 0.7 ? "warn" : "good");
    setRow($, "cw-cond", cs.pan > 0.6 ? "Pan overflowing" : cs.pan > 0.2 ? "Pan filling" : m.condensate > 0.3 ? "Draining" : "Dry", m.sweating ? "Coil sweating onto the deck: cold wet coil, little air" : "", cs.pan > 0.6 ? "crit" : cs.pan > 0.2 || m.sweating ? "warn" : on ? "good" : "");
    const st = $("#cwStatus");
    const [txt, cls] = !on ? ["Off", "off"] : !cp.call && cp.valve === "auto" ? ["Standby · satisfied", "ok"] : noAir ? ["Blower not moving air", "crit"] : m.flowEff < 0.02 ? ["No water through coil", "crit"] : [cool ? "Cooling" : "Heating", m.Q < 0.4 ? "warn" : "ok"];
    st.textContent = txt;
    st.className = `pill ${cls}`;
    $("#cwDisp").textContent = on ? String(cp.cabin) : "";
    const t = Math.floor(cs.t), mm = Math.floor(t / 60) % 60, ss = t % 60, hh = Math.floor(t / 3600);
    $("#cwClock").textContent = `Run time ${hh ? `${hh}:` : ""}${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
    renderSvg(on);
    explainT -= dtReal;
    if (explainT <= 0) { explainT = 0.35; explain(); }
  }

  function renderSvg(on: boolean): void {
    const d = cs.d;
    $("#cwFilterFill").setAttribute("opacity", String(cp.filter / 100));
    $("#cwAirPocket").setAttribute("opacity", cp.airBound ? ".85" : "0");
    $("#cwPan").setAttribute("height", String(Math.round(cs.pan * 22)));
    $("#cwPan").setAttribute("y", String(244 - Math.round(cs.pan * 22)));
    const air = $("#cwAir"), aOn = on && m.airEff > 0.03;
    sc.set(air, "opacity", aOn ? "1" : "0");
    sc.set(air, "animationPlayState", aOn ? "running" : "paused");
    sc.set(air, "animationDuration", `${(0.9 / Math.max(m.airEff, 0.08)).toFixed(2)}s`);
    const bl = $("#cwBlades");
    sc.set(bl, "animationPlayState", on && cp.blower > 0 ? "running" : "paused");
    sc.set(bl, "animationDuration", `${(0.5 / Math.max(cp.blower / 100, 0.05)).toFixed(2)}s`);
    const wOn = m.flowEff > 0.02;
    for (const id of ["#cwInDash", "#cwOutDash"]) {
      sc.set($(id), "opacity", wOn ? ".8" : "0");
      sc.set($(id), "animationPlayState", wOn ? "running" : "paused");
      sc.set($(id), "animationDuration", `${(1 / Math.max(m.flowEff, 0.1)).toFixed(2)}s`);
    }
    $("#cwBypass").setAttribute("opacity", m.valveOpen ? ".15" : ".8");
    $("#cwValveH").setAttribute("transform", m.valveOpen ? "rotate(0 560 110)" : "rotate(90 560 110)");
    $("#cwValveTxt").textContent = cp.valve === "auto" ? (m.valveOpen ? "open (calling)" : "closed (satisfied)") : cp.valve === "open" ? "stuck open" : "stuck closed";
    $("#cwInTxt").textContent = `In ${cp.cwIn}°F`;
    $("#cwOutTxt").textContent = wOn ? `Out ${f0(d.waterOut)}°F` : "Out —";
    $("#cwGpmTxt").textContent = `${f1(m.gpm)} GPM`;
    $("#cwSupplyTxt").textContent = on && m.airEff > 0.03 ? `Supply ${f0(d.supply)}°F` : "Supply: no airflow";
    $("#cwCoilRole").textContent = cp.mode === "cool" ? "Chilled-water coil" : "Heated-water coil";
  }

  function explain(): void {
    const L: [string, string][] = [];
    const add = (l: string, t: string): void => { L.push([l, t]); };
    const cool = cp.mode === "cool";
    if (!cp.power) add("info", "Air handler is off. Water may still circulate through the bypass if the valve is a 3-way; the coil just doesn't see it.");
    else {
      if (cp.valve === "closed") add("crit", "Water valve is stuck closed: water in and water out read the same, the coil is at room temperature and the blower just moves warm air. Check valve power from the board, then the actuator.");
      if (cp.valve === "open") add("warn", "Valve stuck open: the coil keeps cooling with no call, so this cabin over-cools and sweats while the loop loses capacity for the others.");
      if (cp.airBound) add("crit", "Air is trapped in the top of the coil. The valve is open but only a trickle of water passes, so water out comes back barely warmer and the air is barely cold. Bleed the coil at the bleeder until solid water.");
      if (cp.flow < 60 && !cp.airBound && m.valveOpen) add("warn", `Only ${f0(cp.flow)}% of design flow reaches this handler. Water out runs hot because the little water that arrives is used up. Balance the loop, look for a pinched hose or a half-closed service valve.`);
      if (cool && cp.cwIn > 50) add("warn", `Loop water is arriving at ${cp.cwIn} °F. A chilled loop should be 42–48 °F. This handler can only cool the air to a few degrees above the water: the fix is at the chiller, not here.`);
      if (m.airEff < 0.03) add("crit", "No air across the coil. In cool mode a cold wet coil with no airflow sweats onto the deck and the cabin never cools.");
      else if (m.airEff < 0.6) add("warn", `Airflow is ${f0(m.airEff * 100)}% of normal (blower ${cp.blower}%, filter ${cp.filter}% blocked). Supply air gets colder, but there's less of it, and the coil sweats.`);
      if (cs.pan > 0.2) add(cs.pan > 0.6 ? "crit" : "warn", "Condensate pan is filling: the drain can't keep up. Clear the drain line and trap before it ends up in the bilge or on the sole.");
      if (!cp.call && cp.valve === "auto") add("info", "Thermostat satisfied: valve closed, blower may run on or stop depending on the fan setting. Nothing wrong here.");
    }
    if (!L.length) add("ok", `Normal: water in ${cp.cwIn} °F, out ${f0(cs.d.waterOut)} °F, supply air ${f0(cs.d.supply)} °F against ${cp.cabin} °F return, ${f1(m.gpm)} GPM, ${f0(m.cfm)} cfm. About a 10 °F water rise and a 15–20 °F air drop is what a healthy coil looks like.`);
    updChips();
    listHtml($("#cwExplain"), L);
  }

  /* ---- quiz ---- */
  function newQuiz(): void {
    const pool = [...faultsFor(CWAH_FAULTS, "cwah"), ...faultsFor(CWAH_CASES, "cwah")];
    const ps = pool.filter((x) => x.id !== lastQuizId);
    const f = ps[Math.floor(Math.random() * ps.length)];
    lastQuizId = f.id;
    quiz = { f, answered: false };
    resetInto(cp, CWAH_DEFAULTS, f.set);
    cs = initialCwahState(cp);
    $("#cwComplaint").textContent = `"${f.c}"`;
    buildControls($("#cwQuizCtrls"), [{ name: "", items: GROUPS[0].items.slice(0, 2) }], cp as unknown as Record<string, unknown>, "cwq-");
    const answers = [...new Set(pool.map((x) => x.ans))].filter((a) => a !== f.ans);
    const alt = f.accept ? shuffle(f.accept.filter((a) => answers.includes(a))).slice(0, 1) : [];
    const others = shuffle(answers.filter((a) => !alt.includes(a))).slice(0, 5 - alt.length);
    $("#cwChoices").innerHTML = shuffle([f.ans, ...alt, ...others]).map((a) => `<button type="button" class="choice">${a}</button>`).join("");
    $("#cwResult").hidden = true;
    $("#cwExplainCard").hidden = true;
    syncCtl();
  }

  $("#cwChoices").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest(".choice") as HTMLButtonElement | null;
    if (!b || !quiz || quiz.answered) return;
    quiz.answered = true;
    const chosen = b.textContent ?? "";
    const g = grade(quiz.f, chosen);
    const ok = g !== "wrong";
    [...$("#cwChoices").children].forEach((c) => {
      const cb = c as HTMLButtonElement;
      cb.disabled = true;
      if (cb.textContent === quiz!.f.ans) cb.classList.add("right");
      else if (cb === b) cb.classList.add(g === "direction" ? "right" : "wrong");
    });
    const r = $("#cwResult");
    r.hidden = false;
    r.innerHTML = resultHtml(quiz.f, chosen);
    $("#cwExplainCard").hidden = false;
    ctx.log("Water side", quiz.f.ans, ok, 0);
  });
  $("#cwNewQ").addEventListener("click", newQuiz);
  segBind($("#cwSpeed"), (v) => { section.speed = +v; });
  segBind($("#cwModeSeg"), (mode) => {
    quizMode = mode === "quiz";
    $("#cwCtrlCard").hidden = quizMode;
    $("#cwQuizCard").hidden = !quizMode;
    $("#cwExplainCard").hidden = quizMode;
    if (quizMode) newQuiz();
    else { quiz = null; resetInto(cp, CWAH_DEFAULTS); cs = initialCwahState(cp); syncCtl(); }
  });
  setSeg($("#cwSpeed"), "10");
  void unit;

  return section;
}
