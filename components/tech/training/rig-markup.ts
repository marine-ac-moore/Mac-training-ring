/**
 * Static markup for the simulator panels. Rendered once via
 * dangerouslySetInnerHTML so React never reconciles inside it; the engine in
 * lib/training owns everything below this root.
 */
export const RIG_MARKUP = `
<nav class="tabs" aria-label="Sections">
  <button type="button" data-tab="refrigeration" aria-current="page">Refrigeration</button>
  <button type="button" data-tab="electrical" aria-current="false">Electrical</button>
  <button type="button" data-tab="water" aria-current="false">Water side</button>
  <button type="button" data-tab="progress" aria-current="false">Progress</button>
</nav>

<section id="view-refrigeration" class="view">
  <div class="viewhead">
    <div>
      <h2>Refrigeration</h2>
      <p class="sub" id="refSub">Change one thing at a time and watch the gauges respond.</p>
    </div>
    <div class="seg" id="refModeSeg"><button type="button" data-m="practice" aria-pressed="true">Practice</button><button type="button" data-m="quiz" aria-pressed="false">Service call</button></div>
  </div>
  <div class="grid">
    <div class="card a-schem schem">
      <div class="statusbar">
        <span class="minilcd" id="rDisp" title="Unit display">78</span><span class="pill ok" id="rStatus">Running · Cool</span>
        <span class="clock" id="rClock">Run time 00:00</span>
        <span class="spacer"></span>
        <span class="speedlbl">Sim speed</span>
        <div class="seg" id="refSpeed"><button type="button" data-s="1" aria-pressed="false">1×</button><button type="button" data-s="10" aria-pressed="true">10×</button><button type="button" data-s="60" aria-pressed="false">60×</button></div>
      </div>
      <div id="refHost" class="svghost"></div>
      <div class="legend"><span><i style="background:var(--hot)"></i>Hot gas</span><span><i style="background:var(--liq)"></i>Liquid</span><span><i style="background:var(--mix)"></i>Cold liquid/vapor mix</span><span><i style="background:var(--low)"></i>Suction vapor</span><span><i style="background:var(--water)"></i>Seawater</span><span><i style="background:var(--air)"></i><span id="refAirLegend">Airflow</span></span></div>
    </div>
    <div class="card a-read">
      <h3>Gauges &amp; readings</h3>
      <div class="gauges"><figure class="gauge" id="gLow"></figure><figure class="gauge" id="gHigh"></figure></div>
      <div class="readings" id="rReadings"></div>
      <div class="health">
        <div class="hl"><span>Compressor health</span><b id="hVal">100%</b></div>
        <div class="hb"><i id="hBar" style="width:100%"></i></div>
      </div>
    </div>
    <div class="card a-ctrl" id="refCtrlCard">
      <h3>Set up the unit</h3>
      <div class="presets" id="refPresets"></div>
      <div class="groups" id="refControls"></div>
      <div class="row"><button type="button" class="btn" id="refReset">Reset lockout</button><button type="button" class="btn ghost" id="refNew">New compressor &amp; clear ice</button></div>
    </div>
    <div class="card a-ctrl" id="refQuizCard" hidden>
      <div class="row" style="justify-content:space-between"><h3 style="margin:0">Service call</h3><span class="row"><button type="button" class="btn ghost" id="refQReset">Reset lockout</button><button type="button" class="btn" id="refNewQ">New call</button></span></div>
      <p class="complaint" id="refComplaint"></p>
      <p class="sub">Safeties are live here, like on the boat. Turn the unit on, watch the gauges, overboard stream and display. If it locks out, reset it and watch it again. Then pick the cause.</p>
      <p class="mwarn" id="refQuizLink" hidden>The keypad picked in the Control box can't talk to this board, so the display stays dark. On a service call the Unit power switch below runs the unit anyway.</p>
      <div class="groups" id="refQuizCtrls" style="margin-top:10px"></div>
      <div class="choices" id="refChoices"></div>
      <div class="result" id="refResult" hidden></div>
    </div>
    <div class="card a-explain explain" id="refExplainCard">
      <h3>What's happening</h3>
      <ul id="rExplain"></ul>
      <p class="note" id="refNote"></p>
    </div>
  </div>
</section>

<section id="view-electrical" class="view" hidden>
  <div class="viewhead">
    <div>
      <h2>Electrical</h2>
      <p class="sub">The electric box the way Dometic teaches it: breaker, board terminal strip, outputs, compressor, blower, pump. Put two probes on the drawing, jump what the deck says to jump, condemn the part.</p>
    </div>
    <div class="seg" id="elecModeSeg"><button type="button" data-m="practice" aria-pressed="true">Practice</button><button type="button" data-m="quiz" aria-pressed="false">Service call</button></div>
  </div>
  <div class="grid grid-elec">
    <div class="card a-schem schem">
      <div class="statusbar">
        <div class="chips" id="eChips" style="margin:0"></div>
        <span class="spacer"></span>
        <span class="speedlbl">Sim speed</span>
        <div class="seg" id="elecSpeed"><button type="button" data-s="1" aria-pressed="false">1×</button><button type="button" data-s="10" aria-pressed="true">10×</button><button type="button" data-s="30" aria-pressed="false">30×</button></div>
      </div>
      <div id="elecHost" class="svghost"></div>
      <div class="legend"><span><i style="background:var(--hot)"></i>Energized</span><span><i style="background:var(--pipe)"></i>Dead</span><span><i style="background:var(--brass)"></i>Probe point (click)</span></div>
    </div>
    <div class="card a-read">
      <h3>Meter</h3>
      <div class="meter">
        <div class="lcd"><span class="fn" id="mFn">V~</span><span><span class="big" id="mVal">---</span> <span class="unit" id="mUnit"></span></span></div>
        <div class="seg" id="mFnSeg" style="margin-top:8px"><button type="button" data-s="VAC" aria-pressed="true">V~</button><button type="button" data-s="VDC" aria-pressed="false">V⎓</button><button type="button" data-s="Ω" aria-pressed="false">Ω</button><button type="button" data-s="µF" aria-pressed="false">µF</button><button type="button" data-s="A" aria-pressed="false">Clamp</button></div>
        <p class="mprobes" id="mProbes"></p>
        <div class="probesel"><label>A <select id="mA" aria-label="Probe A"></select></label><label>B <select id="mB" aria-label="Probe B"></select></label></div>
        <div class="row"><button type="button" class="btn ghost" id="mDis">Discharge run cap (insulated screwdriver)</button></div>
        <div class="mwarn" id="mWarn" hidden></div>
        <div class="strikes">Safety strikes this session: <b id="mStrikes">0</b></div>
        <div class="plate" id="plate"></div>
      </div>
      <div class="readings" id="eReadings"></div>
    </div>
    <div class="card a-tools">
      <h3>Tools</h3>
      <div class="groups" id="elecTools"></div>
      <h4 class="toolh">Look at it</h4>
      <div class="presets" id="elecInspect"></div>
      <ul class="findings" id="elecFindings"></ul>
      <div class="row"><button type="button" class="btn ghost" id="elecReset">Reset breaker &amp; ELCI</button></div>
    </div>
    <div class="card a-ctrl" id="elecCtrlCard">
      <h3>Set up the fault</h3>
      <div class="presets" id="elecPresets"></div>
      <div class="groups" id="elecControls"></div>
    </div>
    <div class="card a-ctrl" id="elecQuizCard" hidden>
      <div class="row" style="justify-content:space-between"><h3 style="margin:0">Service call</h3><button type="button" class="btn" id="elecNewQ">New call</button></div>
      <p class="complaint" id="elecComplaint"></p>
      <p class="sub">Breaker off and discharge the cap before any Ω or µF test. Parts cannon: <b id="elecCannon">0</b></p>
      <div class="row"><button type="button" class="btn ghost" id="elecQReset">Reset breaker &amp; ELCI</button></div>
      <div class="choices parts" id="elecParts"></div>
      <div class="result" id="elecResult" hidden></div>
    </div>
    <div class="card a-procs">
      <h3>Dometic procedures</h3>
      <div id="elecProcs" class="procs"></div>
    </div>
    <div class="card a-explain explain" id="elecExplainCard">
      <h3>What's happening</h3>
      <ul id="eExplain"></ul>
      <p class="note">Plate amps are the unit's; cap µF, winding ohms and pump amps are typical. Follow the wiring diagram in the box on the real boat.</p>
    </div>
  </div>
</section>

<section id="view-water" class="view" hidden>
  <div class="viewhead">
    <div>
      <h2>Water side</h2>
      <p class="sub">No refrigerant here. Cold water in, cold air out. If the water isn't cold, go look at the chiller.</p>
    </div>
    <div class="seg" id="cwModeSeg"><button type="button" data-m="practice" aria-pressed="true">Practice</button><button type="button" data-m="quiz" aria-pressed="false">Service call</button></div>
  </div>
  <div class="grid">
    <div class="card a-schem schem">
      <div class="statusbar">
        <span class="minilcd" id="cwDisp">78</span><span class="pill ok" id="cwStatus">Cooling</span>
        <span class="clock" id="cwClock">Run time 00:00</span>
        <span class="spacer"></span>
        <span class="speedlbl">Sim speed</span>
        <div class="seg" id="cwSpeed"><button type="button" data-s="1" aria-pressed="false">1×</button><button type="button" data-s="10" aria-pressed="true">10×</button><button type="button" data-s="60" aria-pressed="false">60×</button></div>
      </div>
      <div id="cwHost" class="svghost"></div>
      <div class="legend"><span><i style="background:var(--water)"></i>Chilled water</span><span><i style="background:var(--air)"></i>Airflow</span></div>
    </div>
    <div class="card a-read">
      <h3>Readings</h3>
      <div class="readings" id="cwReadings"></div>
    </div>
    <div class="card a-ctrl" id="cwCtrlCard">
      <h3>Set up the air handler</h3>
      <div class="presets" id="cwPresets"></div>
      <div class="groups" id="cwControls"></div>
    </div>
    <div class="card a-ctrl" id="cwQuizCard" hidden>
      <div class="row" style="justify-content:space-between"><h3 style="margin:0">Service call</h3><button type="button" class="btn" id="cwNewQ">New call</button></div>
      <p class="complaint" id="cwComplaint"></p>
      <p class="sub">Watch water in, water out and supply air. Then pick the cause.</p>
      <div class="groups" id="cwQuizCtrls" style="margin-top:10px"></div>
      <div class="choices" id="cwChoices"></div>
      <div class="result" id="cwResult" hidden></div>
    </div>
    <div class="card a-explain explain" id="cwExplainCard">
      <h3>What's happening</h3>
      <ul id="cwExplain"></ul>
      <p class="note">Teaching approximations for a chilled-water coil. Design flow and cfm come from the unit you picked.</p>
    </div>
  </div>
</section>

<section id="view-progress" class="view" hidden>
  <div class="viewhead">
    <div>
      <h2>Progress</h2>
      <p class="sub" id="progSub">Service-call results for every tech, saved on the shop server.</p>
    </div>
  </div>
  <div class="card" style="margin-bottom:14px">
    <h3>By tech</h3>
    <div class="tbl-wrap"><table id="techTbl"></table></div>
  </div>
  <div class="card">
    <h3>Recent calls</h3>
    <div class="tbl-wrap"><table id="logTbl"></table></div>
  </div>
</section>
`;
