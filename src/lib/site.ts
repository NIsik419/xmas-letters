/** 배포 주소. OG 메타의 절대 URL을 만들 때 씁니다. */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

import type { Lang } from "@/i18n/config";
import { dict } from "@/i18n/dict";

/** 페이지별 openGraph를 덮어쓸 때 사이트 공통 값을 잃지 않도록 합칩니다. */
export function ogBase(lang: Lang = "ko") {
  return { type: "website" as const, siteName: dict[lang].site.name, locale: lang === "en" ? "en_US" : "ko_KR" };
}
