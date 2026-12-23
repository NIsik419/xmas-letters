import { cookies, headers } from "next/headers";
import { LANG_COOKIE, resolveUiLang, type Lang } from "./config";
import { dict } from "./dict";

export async function getUiLang(): Promise<Lang> {
  const [h, c] = await Promise.all([headers(), cookies()]);
  return resolveUiLang({ forced: h.get("x-lang"), cookie: c.get(LANG_COOKIE)?.value, acceptLanguage: h.get("accept-language") });
}

export async function getDict() {
  const lang = await getUiLang();
  return { lang, t: dict[lang] };
}
