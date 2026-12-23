"use client";

import { useI18n, useSetLang } from "@/i18n/client";

export default function LangToggle({ className = "" }: { className?: string }) {
  const { lang, t } = useI18n();
  const setLang = useSetLang();
  return (
    <button
      type="button"
      onClick={() => setLang(lang === "ko" ? "en" : "ko")}
      aria-label={t.site.langToggleLabel}
      lang={lang === "ko" ? "en" : "ko"}
      className={`rounded-full border border-white/15 bg-night-950/50 px-3 py-1.5 text-xs text-cream/80 hover:bg-white/10 ${className}`}
    >
      {t.site.langToggle}
    </button>
  );
}
