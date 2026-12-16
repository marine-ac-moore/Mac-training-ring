/**
 * 2026 Dometic Climate Parts Guide (Rev 1, 12.2025) mapped onto the training
 * rig. Each guide spread is rendered as two images under /training/parts
 * (left page = tables, right page = exploded diagram) and its tables are
 * parsed into rows in data/parts-guide.json. Source PDF on the NAS:
 * Manuals/Dometic website Dec 2026/2026 Dometic Climate Parts Guide.pdf
 * (same file as Price book/Dometic).
 */
import guide from "@/data/parts-guide.json";
import type { Diagram } from "./controls";
import type { UnitModel } from "./types";

export interface PartsPage {
  n: number;
  title: string;
  /** Printed page numbers of the spread (PDF page n = printed 2n-2 / 2n-1) */
  printed: string;
  left: string[][];
  right: string[][];
  images: Diagram[];
}

type GuideJson = Record<string, { title: string; left: string[][]; right: string[][] }>;
const GUIDE = guide as GuideJson;

export const PARTS_GUIDE_NAME = "2026 Dometic Climate Parts Guide (Rev 1, 12.2025)";

const pad = (n: number): string => String(n).padStart(2, "0");

export function partsPage(n: number): PartsPage | null {
  const g = GUIDE[String(n)];
  if (!g) return null;
  const printed = `${2 * n - 2}–${2 * n - 1}`;
  return {
    n,
    title: g.title,
    printed,
    left: g.left,
    right: g.right,
    images: [
      { src: `/training/parts/p${pad(n)}-table.jpg`, caption: `${g.title} — left page (parts table), guide p.${2 * n - 2}` },
      { src: `/training/parts/p${pad(n)}-diagram.jpg`, caption: `${g.title} — right page (diagram / more parts), guide p.${2 * n - 1}` },
    ],
  };
}

export const CONTROL_PAGES = [40, 41, 42, 43] as const;
export const PUMP_PAGES = [44, 45] as const;
export const CW_LOOP_PAGES = [46] as const;

/** Which guide spreads belong to a catalog unit. */
export function partsPagesFor(unit: UnitModel): number[] {
  const f = `${unit.family} ${unit.model}`;
  const has = (re: RegExp): boolean => re.test(f);
  if (unit.brand === "Condaria / SeaStar") return [50];
  if (has(/GVTX/)) return [3];
  if (has(/GTX|GT series|Turbo \(DTU\)|Vector Turbo|Stowaway Turbo/)) return [4, 5];
  if (has(/Vector Compact|DCU/)) return [6];
  if (has(/Low Profile|DLU|EDLE/)) return [7];
  if (has(/Emerald/) && (unit.btu <= 16000 || has(/DEGX/))) return [8, 9];
  if (has(/Emerald|DEUX|DuraSea/)) return [10, 11];
  if (has(/TVE|TurboVap/)) return [12, 13];
  if (has(/EBLE/)) return [15];
  if (has(/EBE/)) return [14];
  if (has(/VARC/)) return [17, 46];
  if (has(/TWCV|TWDX|CHCG|MTC/)) return [18, 19, 46];
  if (has(/MCGX|MCG |MCW|SCG/)) return [20, 21, 22, 23, 24, 46];
  if (has(/Gold series AU|AU-DC|AU air/)) return [25, 26, 27, 34];
  if (has(/^AT series|AT6|AT16/)) return [28, 34];
  if (has(/ATL/)) return [29, 30, 34];
  if (has(/ABL/)) return [31, 34];
  if (has(/ATV/)) return [32, 33, 34];
  if (has(/Fan Coil/)) return [50, 34];
  if (unit.kind === "cwah") return [34];
  return [];
}

/** Rows that look like a parts table (at least one 9-digit Dometic part number). */
export const hasPartNumbers = (rows: string[][]): boolean => rows.some((r) => r.some((c) => /\b\d{9}\b/.test(c)));
