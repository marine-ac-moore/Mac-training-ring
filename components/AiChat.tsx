"use client";

import { track } from "@/lib/tech-identity";
import { useEffect, useRef, useState } from "react";
import { useLang, useT } from "./LangProvider";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface AiChatProps {
  business: string;
  phone: string;
  initialQuestion?: string;
  /** Override the chat backend (tech portal uses /api/tech/chat). */
  endpoint?: string;
}

export function AiChat({
  business,
  phone,
  initialQuestion,
  endpoint = "/api/chat",
}: AiChatProps): React.ReactElement {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const lastMsgRef = useRef<HTMLDivElement>(null);
  const didInit = useRef(false);
  const t = useT();
  const { lang } = useLang();
  const brand = business.split("—")[0].trim();
  const starters = [t("starter1"), t("starter2"), t("starter3"), t("starter4")];

  // On a new ANSWER, land on the top of it so it reads from the beginning.
  // While sending, keep the newest question + thinking indicator in view.
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (last?.role === "assistant") {
      lastMsgRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages]);

  useEffect(() => {
    if (loading)
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [loading]);

  // Auto-send a question passed in from the home page ask bar (once).
  useEffect(() => {
    if (didInit.current) return;
    if (initialQuestion && initialQuestion.trim()) {
      didInit.current = true;
      void send(initialQuestion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function send(text: string): Promise<void> {
    const question = text.trim();
    if (!question || loading) return;
    track("assistant", question);

    const next: ChatMessage[] = [
      ...messages,
      { role: "user", content: question },
    ];
    setMessages(next);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, lang, tech: (() => { try { return localStorage.getItem("macm_tech") ?? undefined; } catch { return undefined; } })() }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || data.error) {
        throw new Error(data.error || "The assistant is unavailable.");
      }
      setMessages([
        ...next,
        { role: "assistant", content: data.reply ?? "" },
      ]);
    } catch (e: unknown) {
      setError(
        e instanceof Error ? e.message : "Something went wrong. Try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:py-24">
      <div className="mb-6 max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-aqua/15 px-2.5 py-0.5 text-[11px] font-semibold text-aqua">
          <span className="size-1.5 rounded-full bg-aqua" />
          Beta · testing
        </span>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl leading-tight text-ink text-balance sm:text-4xl">
          {t("chatHeadingPre")}
          {brand}
          {t("chatHeadingPost")}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-soft text-pretty">
          {t("chatDesc")}
        </p>
      </div>

      {/* Conversation */}
      <div className="glass min-h-[40vh] rounded-3xl p-4 shadow-[var(--shadow-card)] sm:p-6">
        {messages.length === 0 ? (
          <div className="py-6">
            <p className="text-sm font-semibold text-ink-soft">
              {t("chatTry")}
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {starters.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="rounded-2xl border border-line bg-[var(--ovr-soft)] p-3 text-left text-sm text-ink-soft transition hover:border-aqua hover:text-ink"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((m, i) => (
              <div
                key={i}
                ref={i === messages.length - 1 ? lastMsgRef : undefined}
                className={`scroll-mt-24 flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed text-pretty ${
                    m.role === "user"
                      ? "bg-ocean text-onaccent"
                      : "border border-line bg-[var(--ovr-1)] text-ink-soft"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-line bg-[var(--ovr-1)] px-4 py-3 text-sm text-muted">
                  <span className="inline-flex gap-1">
                    <span className="size-1.5 animate-pulse rounded-full bg-aqua" />
                    <span className="size-1.5 animate-pulse rounded-full bg-aqua [animation-delay:150ms]" />
                    <span className="size-1.5 animate-pulse rounded-full bg-aqua [animation-delay:300ms]" />
                  </span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {error && (
        <p className="mt-3 rounded-xl border border-coral/40 bg-coral/10 px-4 py-2 text-sm text-coral">
          {error}
        </p>
      )}

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="mt-4 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t("chatPlaceholder")}
          aria-label={t("chatPlaceholder")}
          className="glass flex-1 rounded-2xl px-4 py-3.5 text-[15px] text-ink shadow-[var(--shadow-card)] outline-none transition placeholder:text-muted focus:border-aqua"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="rounded-2xl bg-signal px-5 py-3.5 text-sm font-bold text-onaccent transition hover:brightness-105 disabled:opacity-40"
        >
          {t("chatSend")}
        </button>
      </form>

      <p className="mt-3 text-xs leading-relaxed text-muted text-pretty">
        {t("chatDisclaimer")} · {brand} {phone}
      </p>
    </div>
  );
}
