/** Animated schematic templates for the training rig. Ids are referenced by the section controllers. */
import type { Metering, SystemKind } from "./types";

const REF_WIDE = `<svg id="refSvg" viewBox="0 0 760 440" role="img" aria-label="Refrigerant and seawater circuit">
<rect class="box" x="40" y="50" width="190" height="140" rx="10"/>
<path class="thin" d="M55 80 q12 -18 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 M55 110 q12 -18 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 M55 140 q12 -18 24 0 t24 0 t24 0 t24 0 t24 0 t24 0"/>
<text class="lbl" x="52" y="168" id="swTitle">Condenser</text>
<text class="lbl-s" x="52" y="183" id="swRole">Seawater coil</text>
<rect class="box" x="520" y="50" width="170" height="140" rx="6"/>
<g id="fins" data-b="528,690,56,150"></g>
<rect id="evapIce" x="520" y="50" width="170" height="140" rx="6" fill="var(--ice)" opacity="0"/>
<text class="lbl" x="530" y="168" id="inTitle">Evaporator</text>
<text class="lbl-s" x="530" y="183" id="inRole">Indoor coil</text>
<rect x="698" y="50" width="14" height="140" rx="3" fill="var(--panel2)" stroke="var(--muted)"/>
<rect id="filterFill" data-b="190" data-h="140" x="698" y="190" width="14" height="0" rx="3" fill="var(--muck)" opacity=".9"/>
<text class="lbl-s" x="694" y="206">%FILTER%</text>
<text class="lbl" x="614" y="30" id="supplyTxt">Supply 59°F</text>
<rect x="506" y="40" width="246" height="268" rx="8" fill="none" stroke="var(--line)" stroke-dasharray="6 5"/><text class="lbl-s" x="512" y="326">%INDOOR%</text><rect x="532" y="194" width="146" height="8" rx="2" fill="var(--panel2)" stroke="var(--muted)"/><text class="lbl-s" x="532" y="216">%PAN%</text><path class="airp" d="M748 120 H714 M605 224 V196 M605 50 V20"/><path class="aird" id="airFlow" d="M748 120 H714 M605 224 V196 M605 50 V20"/><text class="lbl-s" x="716" y="142">%RETURN%</text>
<circle cx="605" cy="260" r="36" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/>
<g id="blades" class="spin"><path d="M605 260 L605 230 M605 260 L631 275 M605 260 L579 275" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/><circle cx="605" cy="260" r="6" fill="var(--ink)"/></g>
<text class="lbl-s" x="648" y="264" id="blowerTxt">%BLOWER%</text>
<path id="pA" class="pipe" d="M350 251 H260 V160 H230"/>
<path id="pB1" class="pipe" d="M230 70 H350"/>
<path id="pB2" class="pipe" d="M410 70 H520"/>
<path id="pC" class="pipe" d="M520 160 H495 V251 H410"/>
<path id="pDis" class="pipe" d="M365 300 V262"/>
<path id="pSuc" class="pipe" d="M395 262 V300"/>
<path class="flow" id="fA" d="M350 251 H260 V160 H230"/>
<path class="flow" id="fB1" d="M230 70 H350"/>
<path class="flow" id="fB2" d="M410 70 H520"/>
<path class="flow" id="fC" d="M520 160 H495 V251 H410"/>
<path class="flow" id="fDis" d="M365 300 V262"/>
<path class="flow" id="fSuc" d="M395 262 V300"/>
<path id="meterDev" d="M350 70 c5 -16 15 -16 20 0 s15 16 20 0 s15 -16 20 0" fill="none" stroke="var(--ink)" stroke-width="2"/>
<text class="lbl-s" x="352" y="100" id="meterTxt">%METER%</text>
<rect x="278" y="62" width="30" height="16" rx="8" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/>
<rect id="drierFill" x="278" y="62" width="30" height="16" rx="8" fill="var(--warn)" opacity="0"/>
<text class="lbl-s" x="276" y="100">Drier</text>
<text class="tag" id="restrTxt" x="262" y="116"></text>
<text class="tag" id="tLiq" x="236" y="58"></text>
<text class="tag" id="tEvap" x="418" y="58"></text>
<text class="tag" id="tDis" x="356" y="288" text-anchor="end"></text>
<text class="tag" id="tSuc" x="404" y="298"></text>
<text class="tag" id="tSwIn" x="22" y="374"></text>
<text class="tag" id="tStr" x="146" y="434"></text>
<text class="tag" id="tPump" x="206" y="352"></text>
<text class="tag" id="tSwOut" x="330" y="40"></text>
<rect class="box" x="350" y="240" width="60" height="22" rx="4"/>
<text class="lbl-s" x="368" y="256">RV</text>
<g id="compG"><rect id="compBody" x="330" y="300" width="100" height="92" rx="30" fill="var(--panel2)" stroke="var(--ink)" stroke-width="2"/>
<text class="lbl" x="380" y="350" text-anchor="middle" style="font-size:12px;letter-spacing:.04em">Compressor</text></g>
<text class="lbl-s" x="380" y="414" text-anchor="middle" id="compState">Running</text>
<g id="drops" opacity="0"><circle cx="388" cy="276" r="3.5" fill="var(--liq)"/><circle cx="402" cy="288" r="3" fill="var(--liq)"/><circle cx="392" cy="294" r="2.5" fill="var(--liq)"/><text x="408" y="274" font-size="12" font-weight="700" fill="var(--crit)">Liquid!</text></g>
<path class="wflow" d="M24 400 H176 M200 376 V300 H70 V190 M210 50 V22 H330"/>
<path class="wdash" id="wdash1" d="M24 400 H176"/><path class="wdash" id="wdash2" d="M200 376 V300 H70 V190"/><path class="wdash" id="wdash3" d="M210 50 V22 H330"/>
<rect id="thruFill" x="16" y="393" width="12" height="14" rx="2" fill="var(--muck)" opacity="0"/>
<line x1="14" y1="360" x2="14" y2="436" stroke="var(--muted)" stroke-width="3"/>
<text class="lbl-s" x="18" y="352">Hull</text>
<g transform="translate(46 400)"><path d="M-12 -9 L0 0 L-12 9Z M12 -9 L0 0 L12 9Z" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/><g id="seacockH"><line x1="0" y1="0" x2="0" y2="-18" stroke="var(--brass)" stroke-width="4" stroke-linecap="round"/></g></g>
<text class="lbl-s" x="26" y="428">Seacock</text>
<rect x="90" y="382" width="50" height="38" rx="5" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/>
<rect id="strainerFill" data-b="418" data-h="34" x="92" y="418" width="46" height="0" fill="var(--muck)"/>
<path d="M96 388 V414 M104 388 V414 M112 388 V414 M120 388 V414 M128 388 V414 M134 388 V414" stroke="var(--muted)" stroke-width="1"/>
<text class="lbl-s" x="92" y="436">Strainer</text>
<circle cx="200" cy="400" r="24" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/>
<g id="pumpImp" class="spin"><path d="M200 400 L200 382 M200 400 L216 409 M200 400 L184 409" stroke="var(--water)" stroke-width="4" stroke-linecap="round"/></g>
<g id="bubbles" opacity="0"><circle cx="190" cy="392" r="4" fill="none" stroke="var(--ink)"/><circle cx="208" cy="404" r="3" fill="none" stroke="var(--ink)"/><circle cx="198" cy="410" r="2.5" fill="none" stroke="var(--ink)"/></g>
<text class="lbl-s" x="230" y="404">Pump</text>
<text class="lbl-s" x="230" y="420" id="pumpTxt">4.5 GPM</text>
<text class="lbl-s" x="276" y="16">Overboard</text>
<text class="lbl-s" x="215" y="40" id="overTxt"></text>
</svg>`;

const REF_TALL = `<svg id="refSvg" viewBox="0 0 400 735" role="img" aria-label="Refrigerant, air and seawater circuit">
<rect x="2" y="36" width="396" height="176" rx="8" fill="none" stroke="var(--line)" stroke-dasharray="6 5"/>
<text class="lbl-s" x="8" y="26">%INDOOR%</text>
<text class="lbl" x="250" y="26" id="supplyTxt">Supply 59°F</text>
<rect x="22" y="60" width="12" height="120" rx="3" fill="var(--panel2)" stroke="var(--muted)"/>
<rect id="filterFill" data-b="180" data-h="120" x="22" y="180" width="12" height="0" rx="3" fill="var(--muck)" opacity=".9"/>
<text class="lbl-s" x="8" y="200">%FILTER%</text>
<rect class="box" x="40" y="60" width="160" height="120" rx="6"/>
<g id="fins" data-b="48,194,66,140"></g>
<rect id="evapIce" x="40" y="60" width="160" height="120" rx="6" fill="var(--ice)" opacity="0"/>
<text class="lbl" x="50" y="158" id="inTitle">Evaporator</text>
<text class="lbl-s" x="50" y="173" id="inRole">Indoor coil</text>
<rect x="84" y="184" width="76" height="8" rx="2" fill="var(--panel2)" stroke="var(--muted)"/><text class="lbl-s" x="100" y="206">%PAN%</text>
<circle cx="300" cy="120" r="38" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/>
<g id="blades" class="spin"><path d="M300 120 L300 90 M300 120 L326 135 M300 120 L274 135" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/><circle cx="300" cy="120" r="6" fill="var(--ink)"/></g>
<text class="lbl" x="300" y="176" text-anchor="middle" id="blowerTxt">%BLOWER%</text>
<path class="airp" d="M2 120 H20 M202 120 H260 M300 80 V36"/><path class="aird" id="airFlow" d="M2 120 H20 M202 120 H260 M300 80 V36"/>
<path id="pA" class="pipe" d="M230 331 H270 V560 H220"/>
<path id="pB1" class="pipe" d="M220 600 H360 V380"/>
<path id="pB2" class="pipe" d="M360 320 V240 H180 V180"/>
<path id="pC" class="pipe" d="M70 180 V331 H170"/>
<path id="pDis" class="pipe" d="M185 385 V342"/>
<path id="pSuc" class="pipe" d="M215 342 V385"/>
<path class="flow" id="fA" d="M230 331 H270 V560 H220"/>
<path class="flow" id="fB1" d="M220 600 H360 V380"/>
<path class="flow" id="fB2" d="M360 320 V240 H180 V180"/>
<path class="flow" id="fC" d="M70 180 V331 H170"/>
<path class="flow" id="fDis" d="M185 385 V342"/>
<path class="flow" id="fSuc" d="M215 342 V385"/>
<path id="meterDev" d="M360 380 c-16 -5 -16 -15 0 -20 s16 -15 0 -20 s-16 -15 0 -20" fill="none" stroke="var(--ink)" stroke-width="2"/>
<text class="lbl-s" x="290" y="355" id="meterTxt">%METER%</text>
<rect x="352" y="440" width="16" height="32" rx="8" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/>
<rect id="drierFill" x="352" y="440" width="16" height="32" rx="8" fill="var(--warn)" opacity="0"/>
<text class="lbl-s" x="304" y="460">Drier</text>
<text class="tag" id="restrTxt" x="280" y="478"></text>
<text class="tag" id="tLiq" x="236" y="592"></text>
<text class="tag" id="tEvap" x="200" y="232"></text>
<text class="tag" id="tDis" x="178" y="366" text-anchor="end"></text>
<text class="tag" id="tSuc" x="222" y="380"></text>
<text class="tag" id="tSwIn" x="24" y="666"></text>
<text class="tag" id="tStr" x="146" y="724"></text>
<text class="tag" id="tPump" x="206" y="652"></text>
<text class="tag" id="tSwOut" x="70" y="513"></text>
<rect class="box" x="170" y="320" width="60" height="22" rx="4"/>
<text class="lbl-s" x="192" y="336">RV</text>
<g id="compG"><rect id="compBody" x="150" y="385" width="100" height="85" rx="30" fill="var(--panel2)" stroke="var(--ink)" stroke-width="2"/>
<text class="lbl" x="200" y="432" text-anchor="middle" style="font-size:12px;letter-spacing:.04em">Compressor</text></g>
<text class="lbl-s" x="186" y="490" text-anchor="middle" id="compState">Running</text>
<g id="drops" opacity="0"><circle cx="222" cy="356" r="3.5" fill="var(--liq)"/><circle cx="210" cy="366" r="3" fill="var(--liq)"/><circle cx="220" cy="374" r="2.5" fill="var(--liq)"/><text x="228" y="360" font-size="12" font-weight="700" fill="var(--crit)">Liquid!</text></g>
<rect class="box" x="40" y="530" width="180" height="100" rx="10"/>
<path class="thin" d="M55 556 q12 -16 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 M55 580 q12 -16 24 0 t24 0 t24 0 t24 0 t24 0 t24 0"/>
<text class="lbl" x="52" y="606" id="swTitle">Condenser</text>
<text class="lbl-s" x="52" y="621" id="swRole">Seawater coil</text>
<path class="wflow" d="M28 690 H178 M200 668 V630 M60 530 V505 H20"/>
<path class="wdash" id="wdash1" d="M28 690 H178"/><path class="wdash" id="wdash2" d="M200 668 V630"/><path class="wdash" id="wdash3" d="M60 530 V505 H20"/>
<rect id="thruFill" x="14" y="683" width="12" height="14" rx="2" fill="var(--muck)" opacity="0"/>
<text class="lbl-s" x="20" y="498">Overboard</text>
<text class="lbl-s" x="70" y="527" id="overTxt"></text>
<line x1="12" y1="650" x2="12" y2="730" stroke="var(--muted)" stroke-width="3"/>
<g transform="translate(46 690)"><path d="M-12 -9 L0 0 L-12 9Z M12 -9 L0 0 L12 9Z" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/><g id="seacockH"><line x1="0" y1="0" x2="0" y2="-18" stroke="var(--brass)" stroke-width="4" stroke-linecap="round"/></g></g>
<text class="lbl-s" x="22" y="726">Seacock</text>
<rect x="90" y="672" width="50" height="38" rx="5" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/>
<rect id="strainerFill" data-b="708" data-h="34" x="92" y="708" width="46" height="0" fill="var(--muck)"/>
<path d="M96 678 V704 M104 678 V704 M112 678 V704 M120 678 V704 M128 678 V704 M134 678 V704" stroke="var(--muted)" stroke-width="1"/>
<text class="lbl-s" x="92" y="726">Strainer</text>
<circle cx="200" cy="690" r="22" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/>
<g id="pumpImp" class="spin"><path d="M200 690 L200 673 M200 690 L215 699 M200 690 L185 699" stroke="var(--water)" stroke-width="4" stroke-linecap="round"/></g>
<g id="bubbles" opacity="0"><circle cx="190" cy="682" r="4" fill="none" stroke="var(--ink)"/><circle cx="208" cy="694" r="3" fill="none" stroke="var(--ink)"/><circle cx="198" cy="700" r="2.5" fill="none" stroke="var(--ink)"/></g>
<text class="lbl-s" x="230" y="688">Pump</text>
<text class="lbl-s" x="230" y="704" id="pumpTxt">4.5 GPM</text>
</svg>`;

const ELEC_WIDE = `<svg id="elecSvg" viewBox="0 0 760 400" role="img" aria-label="Wiring from shore power through breaker and control board to compressor, pump and fan">
<circle cx="62" cy="90" r="28" fill="var(--panel2)" stroke="var(--ink)" stroke-width="2"/>
<circle cx="52" cy="82" r="4" fill="var(--ink)"/><circle cx="72" cy="82" r="4" fill="var(--ink)"/><circle cx="62" cy="102" r="4" fill="var(--ok)"/>
<text class="lbl" x="20" y="44">Shore inlet</text>
<circle id="polLed" cx="62" cy="150" r="8" fill="var(--panel2)" stroke="var(--ink)"/>
<text class="lbl-s" x="20" y="176">Reverse polarity</text>
<path id="w1" class="wire" d="M90 90 H140"/>
<path id="w2" class="wire" d="M200 90 H245"/>
<path id="w3" class="wire" d="M295 90 H340"/>
<path id="w4" class="wire" d="M380 90 H410"/>
<path id="w5" class="wire" d="M540 130 H602"/>
<path id="wCap" class="wire" d="M632 56 V86 M668 56 V86"/>
<path id="w6" class="wire" d="M540 180 H580 V250 H614"/>
<path id="w7" class="wire" d="M540 230 H560 V330 H614"/>
<rect class="box" x="140" y="60" width="60" height="60" rx="5"/>
<text class="lbl-s" x="150" y="84">MAIN</text><text class="lbl-s" x="152" y="100">ELCI</text>
<circle id="elciLed" cx="170" cy="136" r="7" fill="var(--panel2)" stroke="var(--ink)"/>
<text class="lbl-s" x="136" y="44">Main / ELCI</text>
<rect class="box" x="245" y="60" width="50" height="60" rx="5"/>
<rect id="brkLever" data-y0="66" x="262" y="66" width="16" height="22" rx="3" fill="var(--ink)"/>
<text class="lbl-s" x="236" y="44">A/C breaker</text>
<text class="lbl-s" x="252" y="136" id="brkTxt">ON</text>
<rect class="box" x="340" y="70" width="40" height="40" rx="4"/>
<circle cx="352" cy="90" r="4" fill="var(--ink)"/><circle cx="368" cy="90" r="4" fill="var(--ink)"/>
<text class="lbl-s" x="322" y="62">Term. block</text>
<rect class="box" x="410" y="60" width="130" height="200" rx="6"/>
<rect x="422" y="70" width="106" height="28" rx="3" fill="var(--lcd)" stroke="var(--ink)"/>
<text id="boardDisp" x="475" y="90" text-anchor="middle" style="font-family:var(--f-mono);font-size:15px;font-weight:600;fill:var(--lcd-ink)">COOL</text>
<text class="lbl-s" x="420" y="276">Control board</text>
<g><rect x="440" y="118" width="70" height="24" rx="3" fill="var(--panel)" stroke="var(--muted)"/><text class="lbl-s" x="447" y="135">K1 COMP</text><circle id="k1" cx="502" cy="130" r="4" fill="var(--muted)"/></g>
<g><rect x="440" y="168" width="70" height="24" rx="3" fill="var(--panel)" stroke="var(--muted)"/><text class="lbl-s" x="447" y="185">K2 PUMP</text><circle id="k2" cx="502" cy="180" r="4" fill="var(--muted)"/></g>
<g><rect x="440" y="218" width="70" height="24" rx="3" fill="var(--panel)" stroke="var(--muted)"/><text class="lbl-s" x="447" y="235">FAN OUT</text><circle id="k3" cx="502" cy="230" r="4" fill="var(--muted)"/></g>
<rect id="capBody" x="615" y="26" width="70" height="30" rx="8" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/>
<text class="lbl-s" x="622" y="46" id="capTxt">RUN CAP</text>
<g id="ecomp"><circle id="ecompBody" cx="650" cy="130" r="46" fill="var(--panel2)" stroke="var(--ink)" stroke-width="2"/>
<text class="lbl" x="650" y="120" text-anchor="middle">C</text><text class="lbl" x="630" y="150" text-anchor="middle">R</text><text class="lbl" x="670" y="150" text-anchor="middle">S</text></g>
<text class="lbl-s" x="650" y="192" text-anchor="middle" id="ecompTxt">Compressor</text>
<circle cx="640" cy="250" r="24" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/>
<g id="epump" class="spin"><path d="M640 250 L640 233 M640 250 L655 258 M640 250 L625 258" stroke="var(--water)" stroke-width="4" stroke-linecap="round"/></g>
<text class="lbl-s" x="672" y="254">Pump</text>
<circle cx="640" cy="330" r="24" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/>
<g id="efan" class="spin"><path d="M640 330 L640 312 M640 330 L656 339 M640 330 L624 339" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/></g>
<text class="lbl-s" x="672" y="334">%BLOWER%</text>
<path class="gnd" d="M62 118 V375 H720 V130 H696 M360 110 V375"/>
<text class="lbl-s" x="72" y="392">Bonding / ground</text>
<g id="spark" opacity="0"><path d="M700 150 l8 8 l-6 2 l8 10" fill="none" stroke="var(--crit)" stroke-width="2.5"/><text x="712" y="186" font-size="12" font-weight="700" fill="var(--crit)">Short to case</text></g>
<g class="tp"><circle cx="114" cy="110" r="9"/><text x="114" y="114">1</text></g>
<g class="tp"><circle cx="318" cy="110" r="9"/><text x="318" y="114">2</text></g>
<g class="tp"><circle cx="390" cy="122" r="9"/><text x="390" y="126">3</text></g>
<g class="tp"><circle cx="604" cy="96" r="9"/><text x="604" y="100">4</text></g>
<g class="tp"><circle cx="700" cy="20" r="9"/><text x="700" y="24">5</text></g>
<g class="tp"><circle cx="572" cy="148" r="9"/><text x="572" y="152">6</text></g>
<g class="tp"><circle cx="602" cy="350" r="9"/><text x="602" y="354">7</text></g>
<g class="tp"><circle cx="602" cy="270" r="9"/><text x="602" y="274">8</text></g>
</svg>`;

const ELEC_TALL = `<svg id="elecSvg" viewBox="0 0 400 660" role="img" aria-label="Wiring from shore power through breaker and control board to compressor, pump and blower">
<circle cx="60" cy="60" r="28" fill="var(--panel2)" stroke="var(--ink)" stroke-width="2"/>
<circle cx="50" cy="52" r="4" fill="var(--ink)"/><circle cx="70" cy="52" r="4" fill="var(--ink)"/><circle cx="60" cy="72" r="4" fill="var(--ok)"/>
<text class="lbl" x="20" y="20">Shore inlet</text>
<circle id="polLed" cx="60" cy="112" r="8" fill="var(--panel2)" stroke="var(--ink)"/>
<text class="lbl-s" x="74" y="116">Reverse polarity</text>
<path id="w1" class="wire" d="M88 60 H140"/>
<path id="w2" class="wire" d="M200 60 H245"/>
<path id="w3" class="wire" d="M295 60 H340 V150"/>
<path id="w4" class="wire" d="M340 190 V230"/>
<path id="w5" class="wire" d="M225 302 H136"/>
<path id="wCap" class="wire" d="M72 235 V258 M108 235 V258"/>
<path id="w6" class="wire" d="M225 352 H170 V450 H114"/>
<path id="w7" class="wire" d="M225 402 H190 V540 H114"/>
<rect class="box" x="140" y="30" width="60" height="60" rx="5"/>
<text class="lbl-s" x="150" y="54">MAIN</text><text class="lbl-s" x="152" y="70">ELCI</text>
<circle id="elciLed" cx="170" cy="106" r="7" fill="var(--panel2)" stroke="var(--ink)"/>
<text class="lbl-s" x="136" y="20">Main / ELCI</text>
<rect class="box" x="245" y="30" width="50" height="60" rx="5"/>
<rect id="brkLever" data-y0="36" x="262" y="36" width="16" height="22" rx="3" fill="var(--ink)"/>
<text class="lbl-s" x="240" y="20">A/C breaker</text>
<text class="lbl-s" x="252" y="106" id="brkTxt">ON</text>
<rect class="box" x="320" y="150" width="40" height="40" rx="4"/>
<circle cx="332" cy="170" r="4" fill="var(--ink)"/><circle cx="348" cy="170" r="4" fill="var(--ink)"/>
<text class="lbl-s" x="244" y="174">Term. block</text>
<rect class="box" x="200" y="230" width="170" height="190" rx="6"/>
<rect x="212" y="240" width="146" height="28" rx="3" fill="var(--lcd)" stroke="var(--ink)"/>
<text id="boardDisp" x="285" y="260" text-anchor="middle" style="font-family:var(--f-mono);font-size:15px;font-weight:600;fill:var(--lcd-ink)">COOL</text>
<text class="lbl-s" x="200" y="438">Control board</text>
<g><rect x="225" y="290" width="80" height="24" rx="3" fill="var(--panel)" stroke="var(--muted)"/><text class="lbl-s" x="232" y="307">K1 COMP</text><circle id="k1" cx="296" cy="302" r="4" fill="var(--muted)"/></g>
<g><rect x="225" y="340" width="80" height="24" rx="3" fill="var(--panel)" stroke="var(--muted)"/><text class="lbl-s" x="232" y="357">K2 PUMP</text><circle id="k2" cx="296" cy="352" r="4" fill="var(--muted)"/></g>
<g><rect x="225" y="390" width="80" height="24" rx="3" fill="var(--panel)" stroke="var(--muted)"/><text class="lbl-s" x="232" y="407">FAN OUT</text><circle id="k3" cx="296" cy="402" r="4" fill="var(--muted)"/></g>
<rect id="capBody" x="55" y="205" width="70" height="30" rx="8" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/>
<text class="lbl-s" x="62" y="225" id="capTxt">RUN CAP</text>
<g id="ecomp"><circle id="ecompBody" cx="90" cy="300" r="46" fill="var(--panel2)" stroke="var(--ink)" stroke-width="2"/>
<text class="lbl" x="90" y="292" text-anchor="middle">C</text><text class="lbl" x="72" y="320" text-anchor="middle">R</text><text class="lbl" x="108" y="320" text-anchor="middle">S</text></g>
<text class="lbl-s" x="90" y="364" text-anchor="middle" id="ecompTxt">Compressor</text>
<circle cx="90" cy="450" r="24" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/>
<g id="epump" class="spin"><path d="M90 450 L90 433 M90 450 L105 458 M90 450 L75 458" stroke="var(--water)" stroke-width="4" stroke-linecap="round"/></g>
<text class="lbl-s" x="90" y="492" text-anchor="middle">Seawater pump</text>
<circle cx="90" cy="540" r="24" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/>
<g id="efan" class="spin"><path d="M90 540 L90 522 M90 540 L106 549 M90 540 L74 549" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/></g>
<text class="lbl-s" x="90" y="582" text-anchor="middle">%BLOWER%</text>
<path class="gnd" d="M60 88 V96 M48 112 H14 V620 H370 V420 M14 300 H44"/>
<text class="lbl-s" x="22" y="640">Bonding / ground</text>
<g id="spark" opacity="0"><path d="M36 318 l-8 8 l6 2 l-8 10" fill="none" stroke="var(--crit)" stroke-width="2.5"/><text x="4" y="196" font-size="12" font-weight="700" fill="var(--crit)">Short to case</text></g>
<g class="tp"><circle cx="114" cy="80" r="9"/><text x="114" y="84">1</text></g>
<g class="tp"><circle cx="318" cy="80" r="9"/><text x="318" y="84">2</text></g>
<g class="tp"><circle cx="382" cy="170" r="9"/><text x="382" y="174">3</text></g>
<g class="tp"><circle cx="150" cy="320" r="9"/><text x="150" y="324">4</text></g>
<g class="tp"><circle cx="140" cy="212" r="9"/><text x="140" y="216">5</text></g>
<g class="tp"><circle cx="195" cy="288" r="9"/><text x="195" y="292">6</text></g>
<g class="tp"><circle cx="150" cy="556" r="9"/><text x="150" y="560">7</text></g>
<g class="tp"><circle cx="150" cy="466" r="9"/><text x="150" y="470">8</text></g>
</svg>`;

const CWAH_SVG = `<svg id="cwSvg" viewBox="0 0 760 360" role="img" aria-label="Chilled-water air handler: loop water in and out, coil, valve, blower">
<rect x="10" y="20" width="740" height="320" rx="8" fill="none" stroke="var(--line)" stroke-dasharray="6 5"/>
<text class="lbl-s" x="18" y="12">AIR HANDLER · in the cabin, fed by the chiller loop</text>
<rect x="60" y="80" width="14" height="150" rx="3" fill="var(--panel2)" stroke="var(--muted)"/>
<rect id="cwFilterFill" x="60" y="80" width="14" height="150" rx="3" fill="var(--muck)" opacity="0"/>
<text class="lbl-s" x="52" y="250">Filter</text>
<rect class="box" x="90" y="80" width="200" height="150" rx="6"/>
<g id="cwFins" data-b="98,290,86,224"></g>
<rect id="cwAirPocket" x="92" y="82" width="196" height="40" rx="4" fill="var(--panel)" opacity="0"/>
<text class="lbl" x="100" y="206">Coil</text>
<text class="lbl-s" x="100" y="221" id="cwCoilRole">Chilled-water coil</text>
<rect x="110" y="236" width="160" height="8" rx="2" fill="var(--panel2)" stroke="var(--muted)"/>
<rect id="cwPan" x="111" y="244" width="158" height="0" fill="var(--water)" opacity=".7"/>
<text class="lbl-s" x="110" y="262">Drain pan</text>
<path class="airp" d="M20 155 H56 M292 155 H340 M380 115 V60"/><path class="aird" id="cwAir" d="M20 155 H56 M292 155 H340 M380 115 V60"/>
<text class="lbl-s" x="14" y="142">Return</text>
<text class="lbl" x="400" y="48" id="cwSupplyTxt">Supply 58°F</text>
<circle cx="380" cy="155" r="38" fill="var(--panel2)" stroke="var(--ink)" stroke-width="1.5"/>
<g id="cwBlades" class="spin"><path d="M380 155 L380 125 M380 155 L406 170 M380 155 L354 170" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/><circle cx="380" cy="155" r="6" fill="var(--ink)"/></g>
<text class="lbl-s" x="360" y="212">Blower</text>
<path class="wflow" id="cwIn" d="M740 110 H560 V110 H300"/>
<path class="wdash" id="cwInDash" d="M740 110 H560 H300"/>
<path class="wflow" id="cwOut" d="M300 200 H740"/>
<path class="wdash" id="cwOutDash" d="M300 200 H740"/>
<path class="wflow" id="cwBypass" d="M560 110 V200" opacity=".35"/>
<rect class="box" x="540" y="92" width="40" height="36" rx="6"/>
<g id="cwValveH"><line x1="560" y1="110" x2="560" y2="94" stroke="var(--brass)" stroke-width="4" stroke-linecap="round"/></g>
<text class="lbl-s" x="596" y="96">3-way valve</text>
<text class="lbl-s" x="596" y="130" id="cwValveTxt">open</text>
<circle cx="300" cy="100" r="6" fill="var(--panel2)" stroke="var(--ink)"/><text class="lbl-s" x="282" y="84">Bleeder</text>
<text class="lbl-s" x="660" y="100" id="cwInTxt">In 45°F</text>
<text class="lbl-s" x="660" y="222" id="cwOutTxt">Out 52°F</text>
<text class="lbl-s" x="600" y="260">To / from chiller loop</text>
<text class="lbl-s" x="600" y="276" id="cwGpmTxt">4.0 GPM</text>
</svg>`;

export const meterLabel = (m: Metering): string => (m === "captube" ? "Cap tube" : m === "txv" ? "TXV" : m === "eev" ? "EEV" : "CPV (constant-pressure valve)");

interface Words { INDOOR: string; FILTER: string; PAN: string; RETURN: string; BLOWER: string; METER: string }

function words(kind: SystemKind, metering: Metering): Words {
  const meter = meterLabel(metering);
  if (kind === "chiller") {
    return { INDOOR: "CHILLED-WATER SIDE · brazed-plate evaporator", FILTER: "Valves", PAN: "Flow switch", RETURN: "Loop return", BLOWER: "Circ pump", METER: meter };
  }
  if (kind === "dx") {
    return { INDOOR: "AIR HANDLER · remote, via lineset", FILTER: "Filter", PAN: "Drain pan", RETURN: "Return", BLOWER: "Blower", METER: meter };
  }
  return { INDOOR: "INDOOR AIR HANDLER · in the cabin", FILTER: "Filter", PAN: "Drain pan", RETURN: "Return", BLOWER: "Blower", METER: meter };
}

function fill(tpl: string, w: Words): string {
  return tpl.replace(/%([A-Z]+)%/g, (_, k: keyof Words) => w[k] ?? "");
}

export function refSvg(kind: SystemKind, metering: Metering): { wide: string; tall: string } {
  const w = words(kind, metering);
  return { wide: fill(REF_WIDE, w), tall: fill(REF_TALL, w) };
}

export function elecSvg(kind: SystemKind): { wide: string; tall: string } {
  const w = words(kind, "captube");
  return { wide: fill(ELEC_WIDE, w), tall: fill(ELEC_TALL, w) };
}

export const cwahSvg = (): string => CWAH_SVG;
