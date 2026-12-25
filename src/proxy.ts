import { NextResponse, type NextRequest } from "next/server";
import { PREVIEW_HEADER, parsePreviewDate } from "@/lib/season";

/**
 * ?lang=en|ko 로 들어오면 그 요청에 언어를 넘기고(x-lang), 다음 방문을 위해 쿠키로 기억합니다.
 * ?date=2026-12-31 미리보기 날짜도 그 요청에만 넘깁니다(쿠키로 남기지 않음).
 */
export function proxy(req: NextRequest) {
  const l = req.nextUrl.searchParams.get("lang");
  const rawDate = req.nextUrl.searchParams.get("date");
  const date = parsePreviewDate(rawDate) !== null ? rawDate : null;
  const lang = l === "en" || l === "ko" ? l : null;
  if (!lang && !date) return NextResponse.next();
  const h = new Headers(req.headers);
  if (lang) h.set("x-lang", lang);
  if (date) h.set(PREVIEW_HEADER, date);
  const res = NextResponse.next({ request: { headers: h } });
  if (lang) res.cookies.set("lang", lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return res;
}

export const config = {
  matcher: ["/((?!_next/|.*\\..*).*)"],
};
