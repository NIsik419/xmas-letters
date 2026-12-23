"use client";

import { createContext, useCallback, useContext } from "react";
import { useRouter } from "next/navigation";
import { LANG_COOKIE, type Lang } from "./config";
import { dict, type Dict } from "./dict";

const Ctx = createContext<Lang>("ko");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

export function useI18n(): { lang: Lang; t: Dict } {
  const lang = useContext(Ctx);
  return { lang, t: dict[lang] };
}

/** 언어를 바꾸고 서버 화면을 다시 그립니다(쿠키로 기억). */
export function useSetLang() {
  const router = useRouter();
  return useCallback(
    (lang: Lang) => {
      document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
      document.documentElement.lang = lang;
      router.refresh();
    },
    [router],
  );
}
