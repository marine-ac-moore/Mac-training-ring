"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getTech, setTech, subscribeTech, track } from "@/lib/tech-identity";
import { normalizeTech } from "@/lib/tech-name";
import { useT } from "./LangProvider";

// Session storage: the sign-in comes back every time the portal is opened fresh (new tab after closing, app relaunched).
// The name itself stays on the device so it is prefilled and one tap confirms it.
const ACK_KEY = "macm_rules_ack_session";
const listeners = new Set<() => void>();
const subscribe = (fn: () => void): (() => void) => {
  listeners.add(fn);
  const off = subscribeTech(fn);
  return () => {
    listeners.delete(fn);
    off();
  };
};
// Signed in only when this browser session has the acknowledgement and the device has a tech name.
const readAck = (): boolean => {
  try {
    return sessionStorage.getItem(ACK_KEY) === "1" && getTech() !== "";
  } catch {
    return false;
  }
};

const field = "mt-1.5 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface-sunk)] px-4 py-3 text-base text-ink outline-none transition focus:border-aqua";

export function SafetyGate(): React.ReactElement | null {
  const t = useT();
  const steps = [1, 2, 3, 4, 5].map((i) => t(`gateStep${i}`));
  const rules = [1, 2, 3, 4, 5].map((i) => t(`gateRule${i}`));
  const note = t("gateProcedureNote");

  const accepted = useSyncExternalStore(subscribe, readAck, () => false);
  const [name, setName] = useState(() => getTech());
  const [agreed, setAgreed] = useState(false);
  const ready = normalizeTech(name).length >= 2 && agreed;

  const signIn = (): void => {
    if (!ready) return;
    const clean = setTech(name);
    try {
      sessionStorage.setItem(ACK_KEY, "1");
    } catch {
      /* private window: shows again next load */
    }
    track("gate-accept", clean);
    listeners.forEach((fn) => fn());
  };

  useEffect(() => {
    if (!accepted) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [accepted]);

  if (accepted) return null;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="gate-title" className="fixed inset-0 z-50 overflow-y-auto bg-[var(--bg-deep)] text-ink">
      <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col px-5 py-8 sm:px-8 sm:py-12">
        <header className="flex items-baseline justify-between border-b border-[var(--hair)] pb-5">
          <span className="font-[family-name:var(--font-brand)] text-sm uppercase tracking-wide text-ink sm:text-base">Marine A/C &amp; Moore</span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{t("gateEyebrow")}</span>
        </header>

        <h1 id="gate-title" className="mt-8 font-[family-name:var(--font-display)] text-3xl font-medium leading-tight sm:text-4xl">
          {t("gateTitle")}
        </h1>
        <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted">{t("gateIntro")}</p>

        <section className="mt-8 grid gap-6 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--hair)] bg-[var(--paper)] p-5">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-aqua">{t("gateProcedure")}</h2>
            <ol className="mt-3 space-y-2">
              {steps.map((s, i) => (
                <li key={i} className="flex gap-3 text-[13.5px] leading-snug text-ink-soft">
                  <span className="w-5 shrink-0 font-[family-name:var(--font-display)] text-base leading-none text-aqua">{i + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            {note && <p className="mt-4 border-t border-[var(--hair)] pt-3 text-xs leading-relaxed text-muted">{note}</p>}
          </div>

          <div className="rounded-xl border border-[var(--hair)] bg-[var(--paper)] p-5">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-coral">{t("gateNever")}</h2>
            <ul className="mt-3 space-y-2.5">
              {rules.map((item, i) => (
                <li key={i} className="flex gap-3 text-[13.5px] leading-snug text-ink-soft">
                  <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-coral" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <form
          className="mt-8 rounded-xl border border-[var(--line-strong)] bg-[var(--paper)] p-5 sm:p-6"
          onSubmit={(e) => {
            e.preventDefault();
            signIn();
          }}
        >
          <label className="block">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">{t("gateName")}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="name" placeholder={t("gateNamePh")} className={field} />
          </label>

          <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm leading-snug text-ink-soft">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[var(--aqua)]" />
            <span>{t("gateAck")}</span>
          </label>

          <button
            type="submit"
            disabled={!ready}
            className="mt-6 w-full rounded-lg bg-ink px-6 py-3 text-sm font-semibold text-[var(--bg-deep)] transition hover:bg-[var(--ice)] disabled:cursor-not-allowed disabled:opacity-35"
          >
            {t("gateAccept")}
          </button>
        </form>

        <footer className="mt-6 flex flex-col gap-2 text-xs leading-relaxed text-muted sm:flex-row sm:items-start sm:justify-between">
          <p className="max-w-prose">{t("gateAgree")}</p>
          <a href="https://www.google.com" className="shrink-0 underline-offset-2 hover:text-ink hover:underline">{t("gateLeave")}</a>
        </footer>
      </div>
    </div>
  );
}
