import controlsData from "@/data/controls.json";
import controlsEs from "@/data/controls.es.json";
import controlsZh from "@/data/controls.zh.json";
import controlsFr from "@/data/controls.fr.json";
import controlsRu from "@/data/controls.ru.json";
import type { Accent } from "@/lib/knowledge";
import type { Lang } from "@/lib/i18n";

export interface FaultCode {
  code: string;
  meaning: string;
  ownerCheck: string;
}

export interface Control {
  id: string;
  brand: string;
  name: string;
  appliesTo: string;
  source: string;
  reset: string;
  codes: FaultCode[];
}

export interface ControlGroup {
  id: string;
  title: string;
  blurb: string;
  accent: Accent;
  controls: Control[];
}

export interface NeedsManual {
  brand: string;
  note: string;
}

export interface ControlsData {
  intro: string;
  sourceNote: string;
  needsManual: NeedsManual[];
  groups: ControlGroup[];
}

const data = controlsData as ControlsData;

export function getControlsData(): ControlsData {
  return data;
}

export interface IndexedControl extends Control {
  groupId: string;
  groupTitle: string;
  accent: Accent;
}

const BY_LANG: Record<Lang, ControlsData> = {
  en: data,
  es: controlsEs as ControlsData,
  zh: controlsZh as ControlsData,
  fr: controlsFr as ControlsData,
  ru: controlsRu as ControlsData,
};

/** Locale-aware accessors (fall back to English). */
export function getControlsDataFor(lang: Lang): ControlsData {
  return BY_LANG[lang] ?? data;
}
export function getAllControlsFor(lang: Lang): IndexedControl[] {
  return getControlsDataFor(lang).groups.flatMap((g) =>
    g.controls.map((c) => ({
      ...c,
      groupId: g.id,
      groupTitle: g.title,
      accent: g.accent,
    })),
  );
}

export function getAllControls(): IndexedControl[] {
  return data.groups.flatMap((g) =>
    g.controls.map((c) => ({
      ...c,
      groupId: g.id,
      groupTitle: g.title,
      accent: g.accent,
    })),
  );
}

export function totalControlCount(): number {
  return data.groups.reduce((n, g) => n + g.controls.length, 0);
}

export function totalCodeCount(): number {
  return data.groups.reduce(
    (n, g) => n + g.controls.reduce((m, c) => m + c.codes.length, 0),
    0,
  );
}
