/** Builds a fresh practice paper from the bank: different questions, wording and answer order on every draw. */
import type { CoreQuestion } from "./core-bank";

export interface DrawnQuestion {
  id: string;
  topic: string;
  q: string;
  choices: string[];
  /** Index into choices */
  answer: number;
  why: string;
}

export const PAPER_SIZE = 25;
export const CHOICES_PER_QUESTION = 4;
/** The real exam: 18 of 25 per section */
export const PASS_COUNT = 18;

/** Small seeded generator so a paper can be rebuilt from its seed. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], next: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function drawQuestion(src: CoreQuestion, next: () => number): DrawnQuestion {
  const stem = src.stems[Math.floor(next() * src.stems.length)];
  const wrong = shuffle(src.wrong, next).slice(0, CHOICES_PER_QUESTION - 1);
  const choices = shuffle([src.answer, ...wrong], next);
  return { id: src.id, topic: src.topic, q: stem, choices, answer: choices.indexOf(src.answer), why: src.why };
}

/** `n` distinct questions from the bank, spread so no topic dominates, each phrased and ordered by the seed. */
export function drawPaper(bank: readonly CoreQuestion[], seed: number, n = PAPER_SIZE): DrawnQuestion[] {
  const next = rng(seed);
  const byTopic = new Map<string, CoreQuestion[]>();
  for (const q of shuffle(bank, next)) byTopic.set(q.topic, [...(byTopic.get(q.topic) ?? []), q]);
  const picked: CoreQuestion[] = [];
  const topics = shuffle([...byTopic.keys()], next);
  // round-robin across topics until the paper is full
  for (let round = 0; picked.length < Math.min(n, bank.length); round++) {
    for (const t of topics) {
      const q = byTopic.get(t)?.[round];
      if (q) picked.push(q);
      if (picked.length >= n) break;
    }
  }
  return shuffle(picked, next).map((q) => drawQuestion(q, next));
}

export const newSeed = (): number => (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
