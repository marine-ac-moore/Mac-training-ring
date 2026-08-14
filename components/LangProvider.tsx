"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { type Lang, STORAGE_KEY, isLang, t } from "@/lib/i18n";

interface LangContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
}

const LangContext = createContext<LangContextValue>({
  lang: "en",
  setLang: () => {},
});

export function useLang(): LangContextValue {
  return useContext(LangContext);
}

/** Hook returning a translate function bound to the current language. */
export function useT(): (key: string) => string {
  const { lang } = useLang();
  return (key: string) => t(lang, key);
}

export function LangProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && isLang(saved)) setLangState(saved);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
      document.cookie = `${STORAGE_KEY}=${l};path=/;max-age=31536000`;
    } catch {
      /* ignore */
    }
  };

  return (
    <LangContext.Provider value={{ lang, setLang }}>
      {children}
    </LangContext.Provider>
  );
}
