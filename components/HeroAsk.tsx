"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "./icons";
import { useT } from "./LangProvider";

/**
 * The headline call-to-action on the home page: an AI ask bar that hands the
 * question off to the full assistant page (pre-filled, auto-sent).
 */
export function HeroAsk(): React.ReactElement {
  const [q, setQ] = useState("");
  const router = useRouter();
  const t = useT();

  function go(): void {
    const question = q.trim();
    router.push(
      question ? `/tech/assistant?q=${encodeURIComponent(question)}` : "/tech/assistant",
    );
  }

  return (
    <div className="mt-8 max-w-xl">
      <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-aqua">
        <span className="size-1.5 rounded-full bg-aqua" />
        {t("askLabel")}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go();
        }}
        className="glass flex items-center gap-2 rounded-2xl p-2 shadow-[var(--shadow-float)]"
      >
        <SearchIcon className="ml-2 size-5 shrink-0 text-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("askPlaceholder")}
          aria-label={t("askLabel")}
          className="min-w-0 flex-1 bg-transparent py-2.5 text-[15px] text-ink outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          className="shrink-0 rounded-xl bg-signal px-5 py-2.5 text-sm font-bold text-onaccent transition hover:brightness-105"
        >
          {t("askButton")}
        </button>
      </form>
      <p className="mt-2 text-xs text-muted">{t("askSub")}</p>
    </div>
  );
}
