import knowledge from "@/data/knowledge.json";
import knowledgeEs from "@/data/knowledge.es.json";
import knowledgeZh from "@/data/knowledge.zh.json";
import knowledgeFr from "@/data/knowledge.fr.json";
import knowledgeRu from "@/data/knowledge.ru.json";
import type { Lang } from "@/lib/i18n";

export type Likelihood = "common" | "occasional" | "rare";

export interface Cause {
  cause: string;
  likelihood: Likelihood;
}

export interface Symptom {
  id: string;
  question: string;
  summary: string;
  likelyCauses: Cause[];
  checkYourself: string[];
  whatWeDo: string[];
  whenToCall: string;
  relatedParts: string[];
}

export type Accent = "ice" | "ocean" | "signal";

export interface Category {
  id: string;
  title: string;
  shortTitle: string;
  blurb: string;
  jobCount: number;
  accent: Accent;
  symptoms: Symptom[];
}

export interface KnowledgeMeta {
  business: string;
  region: string;
  phone: string;
  phoneHref: string;
  tagline: string;
  generatedFrom: string;
  totalJobs: number;
  disclaimer: string;
  safetyNote: string;
}

export type HazardLevel = "danger" | "warning";

export interface Hazard {
  title: string;
  level: HazardLevel;
  warning: string;
}

export interface EmergencyItem {
  situation: string;
  action: string;
}

export interface SafetyLegal {
  title: string;
  body: string;
  attorneyNote: string;
}

export interface Safety {
  headline: string;
  intro: string;
  coreRule: string;
  generalRules: string[];
  hazards: Hazard[];
  doNotAttempt: string[];
  emergency: EmergencyItem[];
  legal: SafetyLegal;
  acknowledgement: string;
}

export interface Knowledge {
  meta: KnowledgeMeta;
  safety: Safety;
  categories: Category[];
}

const data = knowledge as Knowledge;

export function getKnowledge(): Knowledge {
  return data;
}

export function getMeta(): KnowledgeMeta {
  return data.meta;
}

export function getCategories(): Category[] {
  return data.categories;
}

export function getSafety(): Safety {
  return data.safety;
}

/** Flattened symptom index with parent category, for search. */
export interface IndexedSymptom extends Symptom {
  categoryId: string;
  categoryTitle: string;
  accent: Accent;
}

const BY_LANG: Record<Lang, Knowledge> = {
  en: data,
  es: knowledgeEs as Knowledge,
  zh: knowledgeZh as Knowledge,
  fr: knowledgeFr as Knowledge,
  ru: knowledgeRu as Knowledge,
};

/** Locale-aware accessors (fall back to English). */
export function knowledgeFor(lang: Lang): Knowledge {
  return BY_LANG[lang] ?? data;
}
export function getMetaFor(lang: Lang): KnowledgeMeta {
  return knowledgeFor(lang).meta;
}
export function getCategoriesFor(lang: Lang): Category[] {
  return knowledgeFor(lang).categories;
}
export function getSafetyFor(lang: Lang): Safety {
  return knowledgeFor(lang).safety;
}
export function getAllSymptomsFor(lang: Lang): IndexedSymptom[] {
  return knowledgeFor(lang).categories.flatMap((c) =>
    c.symptoms.map((s) => ({
      ...s,
      categoryId: c.id,
      categoryTitle: c.title,
      accent: c.accent,
    })),
  );
}

export function getAllSymptoms(): IndexedSymptom[] {
  return data.categories.flatMap((c) =>
    c.symptoms.map((s) => ({
      ...s,
      categoryId: c.id,
      categoryTitle: c.title,
      accent: c.accent,
    })),
  );
}

export function totalSymptomCount(): number {
  return data.categories.reduce((n, c) => n + c.symptoms.length, 0);
}
