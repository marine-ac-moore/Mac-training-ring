"use client";

import { useEffect, useSyncExternalStore } from "react";
import { getSafetyFor } from "@/lib/knowledge";
import { useLang, useT } from "./LangProvider";

const ACK_KEY = "macm_rules_ack";
const listeners = new Set<() => void>();
const subscribe = (fn: () => void): (() => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const readAck = (): boolean => {
  try {
    return localStorage.getItem(ACK_KEY) === "1";
  } catch {
    return false;
  }
};

export function SafetyGate(): React.ReactElement | null {
  const { lang } = useLang();
  const t = useT();
  const safety = getSafetyFor(lang);

  // Techs see the shop rules once per device; the full page stays under Shop rules.
  // Server renders the gate, the client hides it once this device has accepted.
  const accepted = useSyncExternalStore(subscribe, readAck, () => false);
  const accept = (): void => {
    try {
      localStorage.setItem(ACK_KEY, "1");
    } catch {
      /* private window: shows again next load */
    }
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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gate-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
    >
      <div className="bg-abyss max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[var(--hair)] text-ink shadow-[var(--shadow-float)]">
        <div className="p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span
              className="flex size-11 items-center justify-center rounded-2xl bg-coral/20 text-2xl"
              aria-hidden
            >
              ⚠️
            </span>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-aqua">
              {t("gateEyebrow")}
            </p>
          </div>

          <h2
            id="gate-title"
            className="mt-4 font-[family-name:var(--font-display)] text-2xl leading-tight"
          >
            {t("gateTitle")}
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-ice/85 text-pretty">
            {safety.coreRule}
          </p>

          <div className="mt-5 rounded-2xl border border-[var(--hair)] bg-[var(--ovr-1)] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-coral">
              {t("gateNever")}
            </p>
            <ul className="mt-2 space-y-1.5">
              {safety.doNotAttempt.slice(0, 4).map((item, i) => (
                <li
                  key={i}
                  className="flex gap-2 text-[13px] leading-relaxed text-ice/85"
                >
                  <span className="mt-1.5 size-1 shrink-0 rounded-full bg-coral" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-5 text-[13px] leading-relaxed text-ice/75 text-pretty">
            {safety.acknowledgement}
          </p>

          <button
            type="button"
            onClick={accept}
            className="mt-6 w-full rounded-full bg-signal px-6 py-3.5 text-sm font-bold text-onaccent transition hover:brightness-105"
          >
            {t("gateAccept")}
          </button>
          <a
            href="https://www.google.com"
            className="mt-3 block text-center text-xs text-ice/60 underline-offset-2 hover:underline"
          >
            {t("gateLeave")}
          </a>

          <p className="mt-5 border-t border-[var(--hair)] pt-4 text-[11px] leading-relaxed text-ice/50">
            {t("gateAgree")}
          </p>
        </div>
      </div>
    </div>
  );
}
