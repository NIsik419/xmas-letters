import type { NextConfig } from "next";

// Next.js 기본 HTML-limited 봇 목록 + 국내 메신저 미리보기 크롤러(카카오톡 등).
// 이 봇들은 처음 받은 HTML의 <head>만 읽으므로 카드별 OG 제목이 처음부터 들어 있어야 합니다.
const DEFAULT_HTML_LIMITED_BOTS =
  "[\\w-]-Google|Google-[\\w-]|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight";
const MESSENGER_BOTS = "kakaotalk-scrap|Kakaotalk|Daumoa|TelegramBot|Line/|Naverbot";

const nextConfig: NextConfig = {
  htmlLimitedBots: new RegExp(`${DEFAULT_HTML_LIMITED_BOTS}|${MESSENGER_BOTS}`, "i"),
  // 카드/트리 데이터는 URL 경로에 담겨 요청마다 달라지므로 동적 렌더링을 기본으로 둡니다.
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // 카드·트리 주소에는 메시지가 담겨 있어서, 외부 사이트로 이동할 때 주소가 넘어가지 않게 합니다.
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
