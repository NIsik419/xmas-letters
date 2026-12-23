import { NextResponse, type NextRequest } from "next/server";

/** ?lang=en|ko 로 들어오면 그 요청에 언어를 넘기고(x-lang), 다음 방문을 위해 쿠키로 기억합니다. */
export function proxy(req: NextRequest) {
  const l = req.nextUrl.searchParams.get("lang");
  if (l !== "en" && l !== "ko") return NextResponse.next();
  const h = new Headers(req.headers);
  h.set("x-lang", l);
  const res = NextResponse.next({ request: { headers: h } });
  res.cookies.set("lang", l, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return res;
}

export const config = {
  matcher: ["/((?!_next/|.*\\..*).*)"],
};
