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
  gateEyebrow: "MACM techs only",
  gateTitle: "Read the shop rules",
  gateNever: "Hard rules",
  gateAccept: "I'm a MACM tech. I work it the factory way.",
  gateLeave: "I'm not a MACM tech",
  gateName: "Your name",
  gateNamePh: "First and last name",
  gateNameHint: "Everything you do in here is logged under this name for the shop.",
  gateAgree: "This portal is internal. Procedures follow the factory manuals and the shop's job history. Shown once per device; the full rules live under Shop rules. Your use of the portal is recorded for the shop.",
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
