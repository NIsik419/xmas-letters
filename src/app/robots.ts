import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

// 카드·트리·편지 링크에는 개인 메시지가 들어 있으므로 검색 노출을 막습니다.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/card/1", "/tree/1", "/letter/1", "/wish/1"] },
    host: siteUrl(),
  };
}
