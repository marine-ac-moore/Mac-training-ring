"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_LINKS } from "@/lib/nav";
import { LANGUAGES, t } from "@/lib/i18n";
import { useLang } from "./LangProvider";

type Theme = "dark" | "light";
const THEME_KEY = "marineac_theme";

function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* ignore storage errors */
  }
}

/** Maps a route to its translation key. */
const NAV_KEY: Record<string, string> = {
  "/": "navHome",
  "/safety": "navSafety",
  "/troubleshooting": "navTroubleshooting",
  "/fault-codes": "navFaultCodes",
  "/assistant": "navAskAI",
};

/**
 * The menu button — page navigation, language, and the dark/light switch.
 * On small screens this is the primary navigation.
 */
export function SettingsMenu(): React.ReactElement {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>("dark");
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { lang, setLang } = useLang();

  useEffect(() => {
    const current =
      (document.documentElement.getAttribute("data-theme") as Theme) || "dark";
    setTheme(current);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const chooseTheme = (val: Theme) => {
    setTheme(val);
    applyTheme(val);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Menu"
        className="flex size-9 items-center justify-center rounded-full border border-line text-ink-soft transition hover:border-aqua hover:text-ink"
      >
        <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden>
          <path
            d="M4 7h16M4 12h16M4 17h16"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="glass-solid animate-rise absolute right-0 top-12 z-50 max-h-[80vh] w-64 overflow-y-auto rounded-2xl p-3 shadow-[var(--shadow-float)]"
        >
          <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
            {t(lang, "menuNavigate")}
          </p>
          <nav className="flex flex-col gap-0.5">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    active
                      ? "bg-[var(--ovr-2)] text-ink"
                      : "text-ink-soft hover:bg-[var(--ovr-1)] hover:text-ink"
                  }`}
                >
                  {t(lang, NAV_KEY[link.href] ?? "") || link.label}
                  {active && (
                    <span className="size-1.5 rounded-full bg-aqua" aria-hidden />
                  )}
                </Link>
              );
            })}
          </nav>

          <p className="px-2 pb-2 pt-4 text-[11px] font-semibold uppercase tracking-wide text-muted">
            {t(lang, "menuLanguage")}
          </p>
          <div className="flex flex-col gap-0.5">
            {LANGUAGES.map((opt) => {
              const active = lang === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => setLang(opt.code)}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    active
                      ? "bg-[var(--ovr-2)] text-ink"
                      : "text-ink-soft hover:bg-[var(--ovr-1)] hover:text-ink"
                  }`}
                >
                  {opt.label}
                  {active && (
                    <span className="size-1.5 rounded-full bg-aqua" aria-hidden />
                  )}
                </button>
              );
            })}
          </div>

          <p className="px-2 pb-2 pt-4 text-[11px] font-semibold uppercase tracking-wide text-muted">
            {t(lang, "menuAppearance")}
          </p>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-line bg-[var(--ovr-1)] p-1.5">
            {(
              [
                { key: "dark", labelKey: "menuDark", icon: "🌙" },
                { key: "light", labelKey: "menuLight", icon: "☀️" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="menuitemradio"
                aria-checked={theme === opt.key}
                onClick={() => chooseTheme(opt.key)}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  theme === opt.key
                    ? "bg-aqua text-onaccent shadow-[var(--shadow-card)]"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                <span aria-hidden>{opt.icon}</span>
                {t(lang, opt.labelKey)}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
