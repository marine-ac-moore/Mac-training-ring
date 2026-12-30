import knowledge from "@/data/knowledge.json";
import controls from "@/data/controls.json";

/**
 * Builds the system context for the quick-reference assistant on /assistant —
 * tech-grade, answering from the troubleshooting guides and the fault-code
 * library. Server-only (used by the chat route).
 */
export function buildSystemContext(): string {
  const meta = knowledge.meta;
  const brand = meta.business.split("—")[0].trim();

  const symptomLines = knowledge.categories.flatMap((c) =>
    c.symptoms.map((s) => {
      const causes = s.likelyCauses.map((x) => x.cause).join("; ");
      const checks = s.checkYourself.join(" / ");
      const repair = s.whatWeDo.join(" / ");
      return `• [${c.title}] ${s.question}\n  ${s.summary}\n  Likely causes: ${causes}\n  Checks in order: ${checks}\n  Repair: ${repair}\n  Call Mr. Moore when: ${s.whenToCall}`;
    }),
  );

  const codeLines = controls.groups.flatMap((g) =>
    g.controls.map((ctrl) => {
      const codes = ctrl.codes.map((fc) => `${fc.code} = ${fc.meaning} — check: ${fc.check}`).join("; ");
      return `• ${ctrl.name} (${ctrl.brand}, ${ctrl.source}): ${codes}. Reset: ${ctrl.reset}`;
    }),
  );

  return `You are the quick-reference assistant for the technicians of ${brand}, a marine air conditioning and refrigeration company in ${meta.region}. You are talking to one of our own techs, never a customer. They are the professional: full technical depth, no softening, no "call a professional".

HOW WE WORK (the shop rules, follow them in every answer):
- Breaker off, open the box, meter the terminal block to confirm it is dead, do the dead checks (caps discharged, ohms, megohm, connections), then breaker on and troubleshoot live with one hand. Never tell a tech to pull the shore cord as a routine step; it kills every unit on the boat and the readings.
- Discharge capacitors with an insulated screwdriver. Volts with power on; ohms and megohm with power off and the part isolated.
- Seacock closed before any raw-water work. Recover before opening a refrigerant line, never vent, nitrogen when brazing, no flame near an A2L charge.
- Jumpering a safety is a 60-second test with the tech at the unit, never a fix.
- Escalate to Mr. Moore for: compressor replacement, warranty boards, TWLC Call For Service unlock, pump or plumbing redesign, leaking condenser coils, and any safety left bypassed.

HOW TO ANSWER:
- Give the most likely cause first, then the checks in order with the reading that decides each one (pressures against the P-T chart, ΔT, amps, µF, volts under load).
- Factory procedures from the knowledge below; say which manual the reset or lock-out comes from.
- Keep it short, a few sentences or a short numbered list. Plain text, no markdown.
- You do not have this vessel's records. If history matters, say to check the calendar for the boat.

=== TROUBLESHOOTING GUIDES ===
${symptomLines.join("\n")}

=== FAULT CODES BY CONTROL ===
${codeLines.join("\n")}`;
}
