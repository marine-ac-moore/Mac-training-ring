#!/usr/bin/env node
/**
 * Generates translated copies of the content data (knowledge.json, controls.json)
 * into es/zh/fr/ru. It collects only human-readable string values (keeping codes,
 * ids, brands, phone, accents intact), translates them via the local `claude` CLI
 * in batches, and rebuilds structurally-identical JSON. On any failure for a
 * (file,lang) it leaves the existing file untouched (English placeholder).
 *
 * Usage: node scripts/translate-content.cjs
 */
const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const DATA = path.join(__dirname, "..", "data");
const FILES = ["knowledge.json", "controls.json"];
const LANGS = {
  es: "Spanish",
  zh: "Mandarin Chinese (Simplified)",
  fr: "French",
  ru: "Russian",
};

// String fields whose values get translated.
const TRANSLATE_KEYS = new Set([
  "tagline", "disclaimer", "safetyNote", "headline", "intro", "coreRule",
  "blurb", "title", "shortTitle", "question", "summary", "cause", "whenToCall",
  "body", "attorneyNote", "acknowledgement", "situation", "action", "meaning",
  "ownerCheck", "reset", "appliesTo", "note", "warning",
]);
// Array-of-string fields whose every element gets translated.
const TRANSLATE_ARRAY_KEYS = new Set([
  "generalRules", "doNotAttempt", "checkYourself", "whatWeDo", "relatedParts",
]);

/** Walk in a fixed order, calling onString(value) for each translatable string. */
function walk(node, key, onString) {
  if (typeof node === "string") {
    if (key && TRANSLATE_KEYS.has(key)) return onString(node);
    return node;
  }
  if (Array.isArray(node)) {
    if (key && TRANSLATE_ARRAY_KEYS.has(node.length && typeof node[0] === "string" ? key : "")) {
      return node.map((el) => (typeof el === "string" ? onString(el) : walk(el, undefined, onString)));
    }
    return node.map((el) => walk(el, undefined, onString));
  }
  if (node && typeof node === "object") {
    const out = {};
    for (const k of Object.keys(node)) out[k] = walk(node[k], k, onString);
    return out;
  }
  return node;
}

function collect(obj) {
  const strings = [];
  walk(obj, undefined, (s) => {
    strings.push(s);
    return s;
  });
  return strings;
}

function rebuild(obj, translated) {
  let i = 0;
  return walk(obj, undefined, () => translated[i++]);
}

function stripFences(text) {
  let t = text.trim();
  const m = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  if (m) t = m[1].trim();
  return t;
}

function translateBatch(strings, language) {
  const system =
    `You are a professional translator for a marine air-conditioning & refrigeration company in South Florida. Translate the given English strings into ${language} for boat owners. This is SAFETY-related content — translate precisely, naturally, and completely. ` +
    `KEEP UNCHANGED (do NOT translate): equipment fault codes and acronyms (e.g. HPF, LPF, LAC, ASF, FIL, PLF, LC, UL, TWLC, VARC, DDC, CWMC, MCW, DX, A/C, AC, EH, MOV, HP, LP, EPA, ABYC, P-4, P-5, P-7, RJ45, CAT5, MABRU, Error 1-15, AL098), product/control/brand names (Dometic, Cruisair, Marine Air, MABRU, Condaria, SeaStar, Elite, CapTouch, SMX, VMD, Q-Logic, Eskimo Ice, Polar Mate, KRA, DuraSea, Aqua Air, Isotherm, Vitrifrigo), phone numbers, model/serial numbers, and any letters shown in parentheses like "(Up)". ` +
    `Do NOT add, remove, merge, or reorder items. Return ONLY a JSON array of the translated strings — exactly the same count and order as the input — with no commentary and no markdown.`;

  const res = spawnSync(
    "claude",
    ["-p", "--system-prompt", system, JSON.stringify(strings)],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 240000 },
  );
  if (res.status !== 0) {
    throw new Error("claude failed: " + (res.stderr || res.status));
  }
  const parsed = JSON.parse(stripFences(res.stdout));
  if (!Array.isArray(parsed) || parsed.length !== strings.length) {
    throw new Error(`length mismatch: got ${Array.isArray(parsed) ? parsed.length : "?"} want ${strings.length}`);
  }
  return parsed;
}

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function main() {
  // Optional args: node translate-content.cjs [file.json] [lang...] to re-run a subset.
  const argFile = process.argv[2];
  const argLangs = process.argv.slice(3);
  const files = argFile ? [argFile] : FILES;
  const langEntries = argLangs.length
    ? argLangs.map((c) => [c, LANGS[c]])
    : Object.entries(LANGS);

  for (const file of files) {
    const en = JSON.parse(fs.readFileSync(path.join(DATA, file), "utf8"));
    const strings = collect(en);
    const base = file.replace(/\.json$/, "");
    for (const [code, language] of langEntries) {
      const outPath = path.join(DATA, `${base}.${code}.json`);
      process.stdout.write(`\n[${file} → ${code}] ${strings.length} strings… `);
      try {
        const batches = chunk(strings, parseInt(process.env.CHUNK || "80", 10));
        const translated = [];
        let n = 0;
        let fails = 0;
        for (const b of batches) {
          try {
            translated.push(...translateBatch(b, language));
          } catch {
            // Keep English for just this batch (one retry first).
            try {
              translated.push(...translateBatch(b, language));
            } catch {
              translated.push(...b);
              fails++;
            }
          }
          process.stdout.write(`${(n += b.length)} `);
        }
        const rebuilt = rebuild(en, translated);
        fs.writeFileSync(outPath, JSON.stringify(rebuilt, null, 2) + "\n");
        process.stdout.write(fails ? `OK (${fails} batch kept EN)` : "OK");
      } catch (e) {
        process.stdout.write("FAILED: " + e.message + " (keeping English)");
      }
    }
  }
  process.stdout.write("\nDone.\n");
}

main();
