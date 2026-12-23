/** 배포 주소. OG 메타의 절대 URL을 만들 때 씁니다. */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const SITE_NAME = "눈꽃우체국";
export const SITE_TAGLINE = "링크 하나로 전하는 크리스마스 카드와 트리";
