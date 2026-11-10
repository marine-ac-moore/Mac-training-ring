export type Lang = "en" | "es";  // zh/fr/ru unwired 2026-09-03 (data kept on disk)

export interface LanguageOption {
  code: Lang;
  label: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
];

export const LANG_NAME: Record<Lang, string> = {
  en: "English",
  es: "Spanish",
};

export const STORAGE_KEY = "marineac_lang";

type Dict = Record<string, string>;

const UI: Record<Lang, Dict> = {
  en: {
    navHome: "Home",
    navSafety: "Safety",
    navTroubleshooting: "Troubleshooting",
    navFaultCodes: "Fault Codes",
    navAskAI: "Ask AI",
    menuNavigate: "Navigate",
    menuLanguage: "Language",
    menuAppearance: "Appearance",
    menuDark: "Dark",
    menuLight: "Light",
    askLabel: "Ask our AI assistant",
    askPlaceholder: "What's your boat doing? e.g. 'runs but won't get cold'",
    askButton: "Ask AI",
    askSub: "Instant, safety-first answers — free to try.",
    chatHeadingPre: "Ask the ",
    chatHeadingPost: " assistant",
    chatDesc:
      "Describe what your marine A/C is doing — in plain words — and get an instant, safety-first answer.",
    chatTry: "Try one of these:",
    chatPlaceholder: "Describe the problem…",
    chatSend: "Ask",
    chatDisclaimer:
      "This assistant gives general guidance only and is not professional advice.",
    starter1: "My A/C is running but the air isn't cold.",
    starter2: "My display shows HPF — what does that mean?",
    starter3: "There's no water coming out of the discharge.",
    starter4: "Water is dripping from the unit into the cabin.",
    gateEyebrow: "Before you begin",
    gateTitle: "Please read and accept",
    gateNever: "Never attempt yourself",
    gateAccept: "I understand & accept",
    gateLeave: "No — take me away from this page",
    gateAgree:
      "By continuing you agree to our safety terms and disclaimer shown in full on this page. This guide is informational only and is not professional advice.",
    callBtn: "Call",
    heroHook: "Keeping your South Florida boating experience cool.",
    heroSub:
      "Your one-stop shop for marine air conditioning and refrigeration — sales, service, and emergency repairs across South Florida, backed by decades in the field.",
    troubleshootBtn: "Troubleshoot my A/C",
    statJobs: "field service jobs",
    statControls: "controls covered",
    statCodes: "fault codes decoded",
    safeStripTitle: "Safety first.",
    safeStripBody:
      "These guides are for understanding and basic checks only — never work on electricity, refrigerant, or below-waterline plumbing yourself.",
    safeStripCta: "Read the safety guide",
    whoLabel: "Who we are",
    whoHeading:
      "The last stop in your search for a reliable A/C & refrigeration company.",
    whoBody:
      "Built on individualized service and a simple promise: to exceed your expectations and keep your boating experience cool. We treat every vessel like our own — diagnosing honestly, fixing it right, and building the kind of long-lasting relationships that mean you only ever need to make one call.",
    doLabel: "What we do",
    svc1T: "Chilled-water systems",
    svc1B: "Design, service, and repair of marine chilled-water plants and air handlers.",
    svc2T: "Direct-expansion (DX)",
    svc2B: "Self-contained and split DX units kept running cold all season.",
    svc3T: "Refrigeration",
    svc3B: "Galley, bait, and storage refrigeration — diagnosis through repair.",
    svc4T: "Emergency repairs",
    svc4B: "Fast response when the A/C quits — South Florida heat doesn't wait.",
    svc5T: "Maintenance checks",
    svc5B: "Routine inspections that catch the small thing before it strands you.",
    svc6T: "Service packages",
    svc6B: "Customizable monthly and quarterly plans tailored to your vessel.",
    warrLabel: "Dometic warranty",
    warrHeading: "Under warranty? We handle the whole claim for you.",
    warrBody:
      "Much of the Dometic, Cruisair, and Marine Air equipment on your boat is covered by a factory warranty. As a Dometic dealer, we manage the entire claim — paperwork, parts, and labor — so a covered repair is one less thing to chase. Not sure if your unit qualifies? Give us the model and serial and we'll check.",
    warrCta: "Check my warranty",
    toolsLabel: "Self-help tools",
    toolsHeading: "Sort it out before you call.",
    toolTroubleT: "Troubleshooting guide",
    toolTroubleB:
      "Find your symptom, see the likely causes, and know what's safe to check yourself.",
    toolCodesT: "Fault-code lookup",
    toolCodesB:
      "What the code on your display means — across every control we service.",
    toolSafetyT: "Safety first",
    toolSafetyB:
      "Read this before touching anything — the hazards and what to never attempt.",
    toolOpen: "Open",
    teaseLabel: "Coming soon · for our customers",
    teaseHeading: "Soon, this guide knows your vessel.",
    teaseBody:
      "We're adding secure customer sign-in. You'll see what we found on your boat on past visits, your service history, and your invoices and estimates — all in one place.",
    teaseCta: "Talk to us",
    footExplore: "Explore",
    tsLibrary: "Troubleshooting library",
    tsHeading: "What's your boat doing?",
    tsIntro:
      "Pick the area that's acting up, or search a symptom — then tap any question to open the full guide right here.",
    tsInteractive: "Interactive",
    tsLoading: "Loading…",
    tsSearchPh: "Search — e.g. 'not cold', 'no water', 'fault code'…",
    fcLibrary: "Controls & fault codes",
    fcHeading: "What's the code on your display?",
    fcSearchPh: "Search a code or control — e.g. 'HPF', 'TWLC', 'MABRU', 'flow'…",
  },
  es: {
    navHome: "Inicio",
    navSafety: "Seguridad",
    navTroubleshooting: "Diagnóstico",
    navFaultCodes: "Códigos de falla",
    navAskAI: "Preguntar a la IA",
    menuNavigate: "Navegar",
    menuLanguage: "Idioma",
    menuAppearance: "Apariencia",
    menuDark: "Oscuro",
    menuLight: "Claro",
    askLabel: "Pregunte a nuestro asistente de IA",
    askPlaceholder: "¿Qué hace su barco? ej. 'funciona pero no enfría'",
    askButton: "Preguntar",
    askSub: "Respuestas instantáneas y seguras — pruébelo gratis.",
    chatHeadingPre: "Pregunte al asistente de ",
    chatHeadingPost: "",
    chatDesc:
      "Describa qué hace su aire acondicionado marino, en palabras simples, y obtenga una respuesta instantánea y segura.",
    chatTry: "Pruebe una de estas:",
    chatPlaceholder: "Describa el problema…",
    chatSend: "Preguntar",
    chatDisclaimer:
      "Este asistente ofrece orientación general y no constituye asesoramiento profesional.",
    starter1: "Mi aire acondicionado funciona pero el aire no enfría.",
    starter2: "Mi pantalla muestra HPF, ¿qué significa?",
    starter3: "No sale agua por la descarga.",
    starter4: "Hay agua goteando de la unidad hacia la cabina.",
    gateEyebrow: "Antes de comenzar",
    gateTitle: "Lea y acepte",
    gateNever: "Nunca lo intente usted mismo",
    gateAccept: "Entiendo y acepto",
    gateLeave: "No — sáqueme de esta página",
    gateAgree:
      "Al continuar, acepta nuestros términos de seguridad y el descargo de responsabilidad que se muestran en esta página. Esta guía es solo informativa y no constituye asesoramiento profesional.",
    callBtn: "Llamar",
    heroHook: "Mantenemos fresca su experiencia náutica en el sur de Florida.",
    heroSub:
      "Su tienda integral de aire acondicionado y refrigeración marina — ventas, servicio y reparaciones de emergencia en todo el sur de Florida, con décadas de experiencia.",
    troubleshootBtn: "Diagnosticar mi A/C",
    statJobs: "trabajos de servicio",
    statControls: "controles cubiertos",
    statCodes: "códigos descifrados",
    safeStripTitle: "La seguridad primero.",
    safeStripBody:
      "Estas guías son solo para entender y hacer comprobaciones básicas — nunca trabaje usted mismo en electricidad, refrigerante o plomería bajo la línea de flotación.",
    safeStripCta: "Leer la guía de seguridad",
    whoLabel: "Quiénes somos",
    whoHeading:
      "La última parada en su búsqueda de una empresa confiable de A/C y refrigeración.",
    whoBody:
      "Basados en un servicio individualizado y una promesa simple: superar sus expectativas y mantener fresca su experiencia náutica. Tratamos cada embarcación como propia — diagnosticando con honestidad, reparando bien y construyendo relaciones duraderas para que solo tenga que hacer una llamada.",
    doLabel: "Lo que hacemos",
    svc1T: "Sistemas de agua refrigerada",
    svc1B: "Diseño, servicio y reparación de plantas de agua refrigerada marina y manejadoras de aire.",
    svc2T: "Expansión directa (DX)",
    svc2B: "Unidades DX autónomas y divididas funcionando frías toda la temporada.",
    svc3T: "Refrigeración",
    svc3B: "Refrigeración de cocina, carnada y almacenamiento — del diagnóstico a la reparación.",
    svc4T: "Reparaciones de emergencia",
    svc4B: "Respuesta rápida cuando el A/C falla — el calor del sur de Florida no espera.",
    svc5T: "Inspecciones de mantenimiento",
    svc5B: "Inspecciones de rutina que detectan el problema pequeño antes de que lo deje varado.",
    svc6T: "Planes de servicio",
    svc6B: "Planes mensuales y trimestrales personalizables para su embarcación.",
    warrLabel: "Garantía Dometic",
    warrHeading: "¿En garantía? Gestionamos todo el reclamo por usted.",
    warrBody:
      "Gran parte del equipo Dometic, Cruisair y Marine Air de su barco está cubierto por garantía de fábrica. Como distribuidor Dometic, gestionamos todo el reclamo — papeleo, piezas y mano de obra — para que una reparación cubierta sea una cosa menos de qué preocuparse. ¿No está seguro si califica? Denos el modelo y número de serie y lo verificamos.",
    warrCta: "Verificar mi garantía",
    toolsLabel: "Herramientas de autoayuda",
    toolsHeading: "Resuélvalo antes de llamar.",
    toolTroubleT: "Guía de diagnóstico",
    toolTroubleB:
      "Encuentre su síntoma, vea las causas probables y sepa qué es seguro revisar usted mismo.",
    toolCodesT: "Búsqueda de códigos",
    toolCodesB:
      "Qué significa el código de su pantalla — en cada control que atendemos.",
    toolSafetyT: "Seguridad primero",
    toolSafetyB:
      "Lea esto antes de tocar nada — los peligros y lo que nunca debe intentar.",
    toolOpen: "Abrir",
    teaseLabel: "Próximamente · para nuestros clientes",
    teaseHeading: "Pronto, esta guía conocerá su embarcación.",
    teaseBody:
      "Estamos agregando inicio de sesión seguro. Verá lo que encontramos en su barco en visitas pasadas, su historial de servicio, y sus facturas y presupuestos — todo en un solo lugar.",
    teaseCta: "Hable con nosotros",
    footExplore: "Explorar",
    tsLibrary: "Biblioteca de diagnóstico",
    tsHeading: "¿Qué le pasa a su barco?",
    tsIntro:
      "Elija el área que falla, o busque un síntoma — luego toque cualquier pregunta para abrir la guía completa aquí mismo.",
    tsInteractive: "Interactivo",
    tsLoading: "Cargando…",
    tsSearchPh: "Buscar — ej. 'no enfría', 'sin agua', 'código de falla'…",
    fcLibrary: "Controles y códigos de falla",
    fcHeading: "¿Qué código muestra su pantalla?",
    fcSearchPh: "Buscar un código o control — ej. 'HPF', 'TWLC', 'MABRU', 'flujo'…",
  },
};

export function t(lang: Lang, key: string): string {
  return UI[lang]?.[key] ?? UI.en[key] ?? key;
}

export function isLang(value: string): value is Lang {
  // A phone that stored zh/fr/ru before the 2026-09-03 trim falls back to English.
  return value === "en" || value === "es";
}
