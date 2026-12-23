import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 카드/트리 데이터는 URL 경로에 담겨 요청마다 달라지므로 동적 렌더링을 기본으로 둡니다.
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
