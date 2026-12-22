export type Lang = "en" | "es"; // es/zh/fr/ru unwired: their data files still carry the old customer wording (data kept on disk)

export interface LanguageOption {
  code: Lang;
  label: string;
}

export const LANGUAGES: LanguageOption[] = [{ code: "en", label: "English" }];

export const LANG_NAME: Record<Lang, string> = {
  en: "English",
  es: "Spanish",
};

export const STORAGE_KEY = "marineac_lang";

type Dict = Record<string, string>;

const EN: Dict = {
  navHome: "Home",
  navSafety: "Shop rules",
  navTroubleshooting: "Troubleshooting",
  navFaultCodes: "Fault Codes",
  navAskAI: "Ask AI",
  menuNavigate: "Navigate",
  menuLanguage: "Language",
  menuAppearance: "Appearance",
  menuDark: "Dark",
  menuLight: "Light",
  askLabel: "Ask the tech assistant",
  askPlaceholder: "What's the unit doing? e.g. 'Elite HPF, strainer clean, head 550 on 410A'",
  askButton: "Ask",
  askSub: "Full depth, grounded in the manual library on the NAS.",
  chatHeadingPre: "Ask the ",
  chatHeadingPost: " assistant",
  chatDesc: "Give it the unit, the readings and the code. Charges, wiring, dealer procedures, parameters: it answers like a tech.",
  chatTry: "Try one of these:",
  chatPlaceholder: "Unit, readings, code…",
  chatSend: "Ask",
  chatDisclaimer: "Internal tool. Check the manual before you change a parameter.",
  starter1: "Elite shows HPF, strainer clean, strong discharge, head 550 psi on R-410A.",
  starter2: "TWLC reads Call For Service. Walk me through the unlock.",
  starter3: "Pump runs but there's no water at the overboard.",
  starter4: "16K Dometic trips the breaker on start on a 115 V boat.",
  gateEyebrow: "Technician portal",
  gateTitle: "Technician sign-in",
  gateIntro: "This portal is for Marine A/C & Moore technicians. Review the service procedure and the standing rules below, enter your name, and sign in. You will be asked each time the portal is opened.",
  gateProcedure: "Service procedure",
  gateStep1: "Switch off the unit's own breaker before opening the electrical box.",
  gateStep2: "Verify the terminal block is dead: L1 to L2, L1 to neutral, L1 to ground.",
  gateStep3: "Discharge the run and start capacitors through a 20,000-ohm resistor.",
  gateStep4: "Complete all resistance and capacitance checks with the power off.",
  gateStep5: "Restore the breaker and take voltage and current readings on the running unit.",
  gateProcedureNote: "Do not disconnect the shore cord as a routine step. The unit's breaker isolates the unit while the rest of the vessel, the battery chargers, and the readings you need stay live.",
  gateRule1: "Refrigerant is recovered, never released, in any quantity.",
  gateRule2: "No safety device is left jumpered, capped, or disconnected. A jumper is a brief test performed with the technician present.",
  gateRule3: "Raw-water plumbing is opened only with the seacock closed.",
  gateRule4: "No brazing on a charged system, and no brazing without nitrogen flowing.",
  gateRule5: "Any safety bypass still in place at the end of a job is reported to Mr. Moore before leaving the vessel.",
  gateNever: "Standing rules",
  gateName: "Technician",
  gateNamePh: "First and last name",
  gateAck: "I have read the service procedure and the standing rules, and I will follow the factory procedures on every job.",
  gateAccept: "Sign in",
  gateLeave: "Not a MACM technician",
  gateAgree: "Procedures in this portal follow the manufacturers' service manuals and the shop's own job history. Activity in the portal is recorded under your name for the shop's records.",
  callBtn: "Call the shop",
  heroHook: "MACM Tech Portal",
  heroSub: "Paperwork, training, inventory, manuals and the assistant in one place. Factory procedures and what we've learned on 3,600 jobs.",
  troubleshootBtn: "Open paperwork",
  statJobs: "field service jobs",
  statControls: "controls covered",
  statCodes: "fault codes decoded",
  safeStripTitle: "Shop rules.",
  safeStripBody: "Breaker off, open the box, meter the block, dead checks, breaker on, troubleshoot it live. Seacock closed before raw-water work. Recover before you open a line.",
  safeStripCta: "Read the shop rules",
  toolsLabel: "Tech tools",
  toolsHeading: "Everything you need on the boat.",
  toolTroubleT: "Troubleshooting",
  toolTroubleB: "Symptom to cause to the checks in order, from the job history.",
  toolCodesT: "Fault codes",
  toolCodesB: "Every control we service: codes, meaning, tech check, reset and lock-out.",
  toolSafetyT: "Shop rules",
  toolSafetyB: "How we work on live equipment: factory procedures and the hard rules.",
  toolOpen: "Open",
  footExplore: "Explore",
  tsLibrary: "Troubleshooting library",
  tsHeading: "What's the unit doing?",
  tsIntro: "Pick the area or search a symptom, then open the guide: likely causes, the checks in order, the repair, and when to call Mr. Moore.",
  tsInteractive: "Interactive",
  tsLoading: "Loading…",
  tsSearchPh: "Search — e.g. 'not cold', 'no water', 'fault code'…",
  fcLibrary: "Controls & fault codes",
  fcHeading: "What's the code on the display?",
  fcSearchPh: "Search a code or control — e.g. 'HPF', 'TWLC', 'MABRU', 'flow'…",
};

const UI: Record<Lang, Dict> = { en: EN, es: EN };

export function t(lang: Lang, key: string): string {
  return UI[lang]?.[key] ?? UI.en[key] ?? key;
}

export function isLang(value: string): value is Lang {
  // Only English is wired while the tech-only rewrite settles; a stored "es" falls back to English.
  return value === "en";
}
