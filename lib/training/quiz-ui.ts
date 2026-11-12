/**
 * Answer buttons for a mystery-fault call. One answer = tap it. When the readings alone
 * can't split several causes, the call says so, lets the tech pick every one that applies,
 * and grades on Check.
 */
import type { Fault } from "./faults";
import { acceptedAnswers, grade } from "./faults";
import { shuffle } from "./rig-ui";

export interface ChoiceBox<P> {
  /** Render the answers for this call, drawing distractors from `pool` */
  show(f: Fault<P>, pool: Fault<P>[]): void;
}

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

export function choiceBox<P>(el: HTMLElement, onAnswer: (f: Fault<P>, picks: string[]) => void): ChoiceBox<P> {
  let current: Fault<P> | null = null;
  let answered = false;

  function finish(picks: string[]): void {
    if (!current || answered) return;
    answered = true;
    const f = current;
    const ok = new Set(acceptedAnswers(f));
    el.querySelectorAll<HTMLButtonElement>(".choice").forEach((b) => {
      const txt = b.textContent ?? "";
      b.disabled = true;
      if (txt === f.ans || (picks.includes(txt) && ok.has(txt))) b.classList.add("right");
      else if (picks.includes(txt)) b.classList.add("wrong");
    });
    el.querySelector<HTMLButtonElement>(".qcheck")?.setAttribute("disabled", "true");
    onAnswer(f, picks);
  }

  el.onclick = (e) => {
    const t = e.target as HTMLElement;
    const check = t.closest(".qcheck");
    if (check && current) {
      finish([...el.querySelectorAll<HTMLButtonElement>('.choice[aria-pressed="true"]')].map((b) => b.textContent ?? ""));
      return;
    }
    const b = t.closest(".choice") as HTMLButtonElement | null;
    if (!b || !current || answered) return;
    if (current.accept?.length) b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
    else finish([b.textContent ?? ""]);
  };

  return {
    show(f, pool) {
      current = f;
      answered = false;
      const multi = !!f.accept?.length;
      const answers = [...new Set(pool.map((x) => x.ans))].filter((a) => a !== f.ans);
      // every accepted alternative that exists as an answer in this pool goes in (up to three), then distractors
      const alts = multi ? shuffle(f.accept!.filter((a) => answers.includes(a))).slice(0, 3) : [];
      const others = shuffle(answers.filter((a) => !alts.includes(a))).slice(0, Math.max(2, 6 - 1 - alts.length));
      const list = shuffle([f.ans, ...alts, ...others]);
      const hint = multi
        ? `<p class="qhint">More than one of these fits the readings on this call. Pick every cause that applies, then Check.</p>`
        : `<p class="qhint">One cause. Tap it.</p>`;
      el.innerHTML = hint + list.map((a) => `<button type="button" class="choice" aria-pressed="false">${esc(a)}</button>`).join("") + (multi ? `<button type="button" class="btn qcheck">Check answer</button>` : "");
    },
  };
}

export { grade };
