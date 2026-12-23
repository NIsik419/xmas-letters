export type Lang = "ko" | "en";
export const LANGS: Lang[] = ["ko", "en"];
export const LANG_COOKIE = "lang";

export function isLang(x: unknown): x is Lang {
  return x === "ko" || x === "en";
}

/**
 * Accept-Language → 언어. 한국어가 첫 선호면 ko, 다른 언어가 먼저면 en, 헤더가 없으면 ko(국내 기본).
 */
export function langFromAcceptLanguage(header: string | null | undefined): Lang {
  if (!header) return "ko";
  const first = header
    .split(",")
    .map((p) => {
      const [tag, q] = p.trim().split(";q=");
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 };
    })
    .filter((x) => x.tag && x.tag !== "*")
    .sort((a, b) => b.q - a.q)[0];
  if (!first) return "ko";
  return first.tag.startsWith("ko") ? "ko" : "en";
}

/** 화면 언어: ?lang(프록시가 x-lang으로 넘김) > 쿠키 > Accept-Language > ko */
export function resolveUiLang(input: { forced?: string | null; cookie?: string | null; acceptLanguage?: string | null }): Lang {
  if (isLang(input.forced)) return input.forced;
  if (isLang(input.cookie)) return input.cookie;
  return langFromAcceptLanguage(input.acceptLanguage);
}
