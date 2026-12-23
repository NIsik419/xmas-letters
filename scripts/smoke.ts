/**
 * 실행 중인 서버에 요청을 보내 핵심 경로와 OG 메타를 확인하는 스모크 테스트.
 * 사용: npm run build && npm start (다른 터미널) → BASE_URL=http://localhost:3000 npm run smoke
 */
import { encodeCard } from "../src/lib/card";

const base = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
let failed = 0;

async function check(name: string, path: string, expect: (html: string, res: Response) => string | null, ua?: string) {
  const res = await fetch(base + path, { headers: ua ? { "user-agent": ua } : {} });
  const html = await res.text();
  const problem = expect(html, res);
  if (problem) {
    failed++;
    console.log(`✗ ${name}: ${problem}`);
  } else {
    console.log(`✓ ${name}`);
  }
}

const head = (html: string) => html.slice(0, html.indexOf("</head>"));
const card = encodeCard({ design: "snowy", to: "지민", from: "서준", message: "메리 크리스마스!" });
const KAKAO = "kakaotalk-scrap/1.0; +https://devtalk.kakao.com/";

async function main() {
  await check("랜딩", "/", (h, r) => (r.status === 200 && h.includes("카드 만들기") && h.includes("내 트리 꾸미기") ? null : `status ${r.status}`));
  await check("카드 작성", "/card/new", (h, r) => (r.status === 200 && h.includes("링크 만들기") ? null : `status ${r.status}`));
  await check(
    "카드 OG (카카오 크롤러)",
    `/card/${card}`,
    (h) => {
      const hd = head(h);
      if (!hd.includes('property="og:title" content="지민님에게 크리스마스 카드가 도착했어요"')) return "og:title 없음";
      if (!/property="og:image" content="[^"]+opengraph-image/.test(hd)) return "og:image 없음";
      return null;
    },
    KAKAO,
  );
  await check("손상된 카드 링크", "/card/1broken@@", (h) => (h.includes("링크가 손상됐어요") ? null : "오류 화면 아님"));
  await check("너무 긴 카드 링크", `/card/1${"A".repeat(4100)}`, (h) => (h.includes("링크가 너무 길어요") ? null : "오류 화면 아님"));
  await check("OG 이미지", `/card/${card}/opengraph-image`, (_h, r) =>
    r.status === 200 && r.headers.get("content-type")?.includes("image/png") ? null : `status ${r.status}`,
  );
  await check("404", "/no-such-page", (h, r) => (r.status === 404 && h.includes("길을 잃었어요") ? null : `status ${r.status}`));

  console.log(failed ? `\n${failed}개 실패` : "\n모두 통과");
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
