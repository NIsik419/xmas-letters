/**
 * 실행 중인 서버에 요청을 보내 핵심 경로와 OG 메타를 확인하는 스모크 테스트.
 * 사용: npm run build && npm start (다른 터미널) → BASE_URL=http://localhost:3000 npm run smoke
 */
import { encodeCard } from "../src/lib/card";
import { encodeTree } from "../src/lib/tree";
import { encodeLantern } from "../src/lib/lantern";

const base = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
let failed = 0;

async function check(
  name: string,
  path: string,
  expect: (html: string, res: Response) => string | null,
  ua?: string,
  acceptLanguage?: string,
) {
  const headers: Record<string, string> = {};
  if (ua) headers["user-agent"] = ua;
  if (acceptLanguage) headers["accept-language"] = acceptLanguage;
  const res = await fetch(base + path, { headers });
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
const card = encodeCard({ design: "snowy", to: "지민", from: "서준", message: "메리 크리스마스!", lang: "ko" });
const cardEn = encodeCard({ design: "snowy", to: "Emma", from: "Noah", message: "Merry Christmas!", lang: "en" });
const tree = encodeTree({
  id: "abcd2345",
  name: "하늘",
  ornaments: [
    { slot: 0, type: "bell", by: "", message: "" },
    { slot: 4, type: "snowman", by: "민수", message: "메리 크리스마스" },
  ],
  lang: "ko",
});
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
  await check(
    "영어 카드 OG (왓츠앱 크롤러)",
    `/card/${cardEn}`,
    (h) => {
      const hd = head(h);
      if (!hd.includes('property="og:title" content="Emma, a Christmas card has arrived for you"')) return "영어 og:title 없음";
      if (!hd.includes('property="og:locale" content="en_US"')) return "og:locale en_US 없음";
      return null;
    },
    "WhatsApp/2.23.20.0",
  );
  await check("영어 화면(?lang=en)", "/card/new?lang=en", (h) => (h.includes("Write a Christmas card") && h.includes('lang="en"') ? null : "영어 화면 아님"));
  await check("영어 화면(Accept-Language)", "/tree/new", (h) => (h.includes("Decorate my tree") ? null : "영어 화면 아님"), undefined, "en-US,en;q=0.9");
  await check("손상된 카드 링크", "/card/1broken@@", (h) => (h.includes("링크가 손상됐어요") ? null : "오류 화면 아님"));
  await check("너무 긴 카드 링크", `/card/1${"A".repeat(4100)}`, (h) => (h.includes("링크가 너무 길어요") ? null : "오류 화면 아님"));
  await check("OG 이미지", `/card/${card}/opengraph-image`, (_h, r) =>
    r.status === 200 && r.headers.get("content-type")?.includes("image/png") ? null : `status ${r.status}`,
  );
  await check("트리 만들기", "/tree/new", (h, r) => (r.status === 200 && h.includes("내 트리 만들기") ? null : `status ${r.status}`));
  await check(
    "트리 OG",
    `/tree/${tree}`,
    (h) => (head(h).includes('property="og:title" content="하늘님의 크리스마스 트리"') ? null : "og:title 없음"),
    KAKAO,
  );
  await check("트리 상태 재현", `/tree/${tree}`, (h) => (h.includes("메리 크리스마스") && h.includes("민수") ? null : "메시지가 렌더되지 않음"));
  await check("손상된 트리 링크", "/tree/1zz", (h) => (h.includes("링크가 손상됐어요") || h.includes("내용을 읽을 수 없어요") ? null : "오류 화면 아님"));
  await check("봉인 편지 쓰기", "/letter/new", (h, r) => (r.status === 200 && h.includes("봉인하고 링크 만들기") ? null : `status ${r.status}`));
  await check("소원 카드", "/wish", (h, r) => (r.status === 200 && h.includes("소원 카드 만들기") ? null : `status ${r.status}`));
  await check("산타에게 편지", "/santa", (h, r) => (r.status === 200 && h.includes("북극으로 보내기") ? null : `status ${r.status}`));
  await check("마을", "/village", (h, r) => (r.status === 200 && h.includes("따끈 빵집") ? null : `status ${r.status}`));
  await check("걸어 다니는 마을", "/world", (h, r) => (r.status === 200 && h.includes("눈꽃 마을 걷기") ? null : `status ${r.status}`));
  await check("서울 첫 크리스마스", "/seoul?lang=en", (h, r) => (r.status === 200 && h.includes("Your First Christmas in Seoul") ? null : `status ${r.status}`));
  await check("서울 스탬프 퀘스트", "/seoul/quest", (h, r) => (r.status === 200 && h.includes("서울 스탬프 퀘스트") ? null : `status ${r.status}`));
  await check("서울 타입 결과", "/seoul/type/river?l=en", (h, r) => (r.status === 200 && h.includes("Han River Blanket Picnicker") ? null : `status ${r.status}`));
  await check("새해 소원 등불", "/seoul/lantern", (h, r) => (r.status === 200 && h.includes("새해 소원 등불") ? null : `status ${r.status}`));
  const lantern = encodeLantern({ wish: "Speak better Korean in 2027", country: "US", name: "Alex", lang: "en" });
  await check("받은 소원등 미리보기", `/lantern/${lantern}`, (h, r) => (r.status === 200 && head(h).includes("Alex&#x27;s wish lantern") && head(h).includes("og:image") ? null : `status ${r.status} 또는 og 없음`), KAKAO);
  await check("손상된 소원등 링크", "/lantern/1zz", (h) => (h.includes("링크가 손상됐어요") || h.includes("내용을 읽을 수 없어요") ? null : "오류 화면 아님"));
  await check("연말 모드 12/31 미리보기", "/?3d=0&lang=ko&date=2026-12-31", (h) => (h.includes("연말 소원 마을") && !h.includes("올해 크리스마스는") ? null : "연말 문구 아님"));
  await check("연말 모드 1/1 미리보기", "/?3d=0&lang=ko&date=2027-01-01", (h) => (h.includes("새해 첫 소원") ? null : "새해 문구 아님"));
  await check("연말 모드 12/25 미리보기", "/?3d=0&lang=ko&date=2026-12-25", (h) => (h.includes("올해 크리스마스는") && !h.includes("연말 소원 마을") ? null : "크리스마스 문구 아님"));
  await check("404", "/no-such-page", (h, r) => (r.status === 404 && h.includes("길을 잃었어요") ? null : `status ${r.status}`));

  console.log(failed ? `\n${failed}개 실패` : "\n모두 통과");
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
