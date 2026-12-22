"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { getSafetyFor } from "@/lib/knowledge";
import { getTech, setTech, subscribeTech, track } from "@/lib/tech-identity";
import { normalizeTech } from "@/lib/tech-name";
import { useLang, useT } from "./LangProvider";

// Bump the version when the gate wording changes: every device then accepts again and re-enters its name.
const ACK_KEY = "macm_rules_ack_v2";
const listeners = new Set<() => void>();
const subscribe = (fn: () => void): (() => void) => {
  listeners.add(fn);
  const off = subscribeTech(fn);
  return () => {
    listeners.delete(fn);
    off();
  };
};
// Accepted only when this device has both the acknowledgement and a tech name.
const readAck = (): boolean => {
  try {
    return localStorage.getItem(ACK_KEY) === "1" && getTech() !== "";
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
  const [name, setName] = useState(() => getTech());
  const ready = normalizeTech(name).length >= 2;
  const accept = (): void => {
    if (!ready) return;
    const clean = setTech(name);
    try {
      localStorage.setItem(ACK_KEY, "1");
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

          <label className="mt-6 block">
            <span className="text-xs font-semibold uppercase tracking-wide text-aqua">{t("gateName")}</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") accept();
              }}
              maxLength={40}
              autoComplete="name"
              placeholder={t("gateNamePh")}
              className="mt-1.5 w-full rounded-xl border border-[var(--hair)] bg-[var(--ovr-1)] px-4 py-3 text-base text-ink outline-none focus:border-aqua"
            />
            <span className="mt-1.5 block text-[11px] text-ice/60">{t("gateNameHint")}</span>
          </label>

          <button
            type="button"
            onClick={accept}
            disabled={!ready}
            className="mt-4 w-full rounded-full bg-signal px-6 py-3.5 text-sm font-bold text-onaccent transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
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
