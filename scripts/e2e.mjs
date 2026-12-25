/**
 * 브라우저 E2E(핵심 동선). 실행 중인 서버와 Chrome/Chromium 실행 파일이 필요합니다.
 *   BASE_URL=http://localhost:3000 CHROME_PATH=/path/to/chrome npm run e2e
 * CHROME_PATH가 없으면 playwright-core가 아는 기본 위치를 시도합니다.
 */
import { chromium } from "playwright-core";

const base = (process.env.BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const executablePath = process.env.CHROME_PATH || undefined;
// 3D 장면 확인용: GPU가 없는 CI에서도 WebGL이 돌도록 소프트웨어 렌더러를 허용
const browser = await chromium.launch({ executablePath, args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const vp = { viewport: { width: 390, height: 844 }, locale: "ko-KR" };
const errors = [];
let failed = 0;

async function step(name, fn) {
  try {
    await fn();
    console.log(`✓ ${name}`);
  } catch (e) {
    failed++;
    console.log(`✗ ${name}: ${String(e).split("\n")[0]}`);
  }
}

async function page(ctxOpts = {}) {
  const ctx = await browser.newContext({ ...vp, ...ctxOpts });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => errors.push(String(e)));
  return p;
}

const shareUrl = async (p, prefix) => {
  await p.waitForFunction((pre) => document.querySelector("#share-url")?.value.includes(pre), prefix);
  return p.inputValue("#share-url");
};

let cardUrl = "";
await step("랜딩이 390px에서 가로로 넘치지 않음", async () => {
  const p = await page();
  await p.goto(base + "/");
  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  if (sw > 390) throw new Error(`scrollWidth ${sw}`);
});

await step("카드: 작성 → 링크 → 새 창에서 펼치기", async () => {
  const p = await page();
  await p.goto(base + "/card/new");
  await p.click("text=벽난로 앞");
  await p.fill("#to", "지민");
  await p.fill("#from", "서준");
  await p.fill("#message", "올해도 고마웠어!");
  await p.click("text=링크 만들기");
  cardUrl = await shareUrl(p, "/card/1");
  const v = await page();
  await v.goto(cardUrl);
  await v.click('button[aria-label*="봉투 열기"]');
  await v.waitForSelector("text=From. 서준", { timeout: 8000 });
  await v.waitForSelector("text=서준님에게 답장 카드 쓰기");
});

await step("카드: 잘못된 링크는 오류 화면", async () => {
  const p = await page();
  await p.goto(base + "/card/1broken@@");
  await p.waitForSelector("text=링크가 손상됐어요");
});

await step("트리: 주인 생성 → 친구 방문 → 주인에게 합쳐짐 → 링크만으로 재현", async () => {
  const owner = await page();
  await owner.goto(base + "/tree/new");
  await owner.fill("#name", "하늘");
  await owner.click("button:has-text('내 트리 만들기')");
  await owner.waitForSelector("text=친구에게 트리 링크 보내기");
  const ownerUrl = owner.url();
  const friend = await page();
  await friend.goto(ownerUrl);
  await friend.click("text=오너먼트 달고 한마디 남기기");
  await friend.click("label:has-text('하트')");
  await friend.fill("#by", "민수");
  await friend.fill("#msg", "메리 크리스마스");
  await friend.click("button:has-text('트리에 달기')");
  const back = await shareUrl(friend, "/tree/1");
  await owner.goto(back);
  await owner.waitForSelector("text=새로 달렸어요");
  const fresh = await page();
  await fresh.goto(owner.url());
  await fresh.waitForSelector("text=메리 크리스마스");
});

await step("봉인 편지: 크리스마스 전 잠김, 0시가 되면 열림", async () => {
  const p = await page();
  await p.goto(base + "/letter/new");
  await p.fill("#to", "엄마");
  await p.fill("#from", "막내");
  await p.fill("#message", "사랑해요");
  await p.click("text=봉인하고 링크 만들기");
  const url = await shareUrl(p, "/letter/1");
  const year = Number((await p.textContent("h2")).match(/(\d{4})년/)[1]);
  const edge = await page();
  await edge.clock.install({ time: new Date(`${year}-12-24T23:59:57+09:00`) });
  await edge.goto(url);
  await edge.waitForSelector("text=크리스마스 아침에 열려요");
  if ((await edge.content()).includes("사랑해요")) throw new Error("잠긴 화면에 본문이 보임");
  await edge.clock.runFor(5000);
  await edge.waitForSelector("text=사랑해요", { timeout: 5000 });
});

await step("마을: 가게 열기와 종소리 토글", async () => {
  const p = await page();
  await p.goto(base + "/village");
  await p.click("g[aria-label='따끈 빵집 들어가기']");
  await p.waitForSelector("text=준비 중");
  await p.keyboard.press("Escape");
  await p.click("text=종소리 켜기");
  await p.click("text=종소리 끄기");
});

await step("3D 첫 화면(?3d=1): 탭으로 트리 패널, 닫으면 복귀, 마을 사진 1080x1920", async () => {
  const p = await page({ acceptDownloads: true });
  await p.goto(base + "/?3d=1");
  await p.waitForSelector("[data-home-mode='3d']");
  await p.waitForFunction(() => !!window.__noonkkotVillage);
  await p.waitForTimeout(3200);
  const t = await p.evaluate(() => window.__noonkkotVillage.project("tree"));
  await p.mouse.click(t.x, t.y);
  await p.waitForSelector("text=광장의 크리스마스 트리", { timeout: 5000 });
  await p.keyboard.press("Escape");
  await p.waitForTimeout(1300);
  const post = await p.evaluate(() => window.__noonkkotVillage.project("post"));
  await p.mouse.click(post.x, post.y);
  await p.waitForSelector("text=무엇을 보낼까요?", { timeout: 5000 });
  await p.keyboard.press("Escape");
  const [dl] = await Promise.all([p.waitForEvent("download", { timeout: 15000 }), p.click("text=마을 사진 찍기")]);
  const buf = await (await dl.createReadStream()).toArray().then((c) => Buffer.concat(c));
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  if (w !== 1080 || h !== 1920) throw new Error(`캡처 크기 ${w}x${h}`);
});

await step("영어: 카드 작성 → 링크에 언어가 담기고 받는 쪽 미리보기가 영어", async () => {
  const p = await page({ locale: "en-US" });
  await p.goto(base + "/card/new");
  await p.waitForSelector("text=Write a Christmas card");
  await p.fill("#to", "Emma");
  await p.fill("#from", "Noah");
  await p.fill("#message", "Merry Christmas!");
  await p.click("text=Create link");
  const url = await shareUrl(p, "/card/1");
  // 한국어 기기로 열어도 미리보기(OG)는 만든 사람의 언어(영어)
  const ko = await page();
  await ko.goto(url);
  const og = await ko.getAttribute('meta[property="og:title"]', "content");
  if (og !== "Emma, a Christmas card has arrived for you") throw new Error(`og:title ${og}`);
  await ko.waitForSelector("text=봉투를 눌러 열어 보세요");
});

await step("언어 버튼: 한국어 → English 전환이 유지됨", async () => {
  const p = await page();
  await p.goto(base + "/tree/new");
  await p.click("button:has-text('English')");
  await p.waitForSelector("text=Decorate my tree");
  await p.goto(base + "/card/new");
  await p.waitForSelector("text=Write a Christmas card");
});

await step("3D 끄기(?3d=0): 기존 메뉴형 첫 화면", async () => {
  const p = await page();
  await p.goto(base + "/?3d=0");
  await p.waitForSelector("[data-home-mode='classic']");
  await p.waitForSelector("text=더 놀거리");
});

await step("걸어 다니는 마을(/world): 걷기·벽 충돌·우체국 실내·창구에서 카드 쓰기", async () => {
  const p = await page();
  await p.goto(base + "/?3d=1");
  await p.waitForSelector("[data-enter-world]", { timeout: 20000 });
  await p.goto(base + "/world?q=0");
  await p.waitForFunction(() => window.__noonkkotWorld?.state().ready, null, { timeout: 60000 });
  const w = (fn, arg) => p.evaluate(fn, arg);
  // 1) 앞으로 걷기
  const z0 = await w(() => window.__noonkkotWorld.state().z);
  await p.keyboard.down("w");
  await p.waitForTimeout(2000);
  await p.keyboard.up("w");
  const z1 = await w(() => window.__noonkkotWorld.state().z);
  if (!(z1 < z0 - 0.5)) throw new Error(`did not walk: ${z0} -> ${z1}`);
  // 2) 장난감 공방 벽(정면 x=-7)으로 걸어 들어가도 뚫리지 않음
  await w(() => window.__noonkkotWorld.teleport(-5.2, 30, -Math.PI / 2));
  await p.keyboard.down("w");
  await p.waitForTimeout(2500);
  await p.keyboard.up("w");
  const x = await w(() => window.__noonkkotWorld.state().x);
  if (x < -6.6) throw new Error(`walked into the wall: x=${x}`);
  // 3) 우체국 문 앞 → E → 실내
  await w(() => window.__noonkkotWorld.teleport(0, -20, Math.PI));
  await p.waitForSelector("[data-prompt='post']", { timeout: 10000 });
  await p.keyboard.press("e");
  await p.waitForSelector("[data-world='3d'][data-area='post']", { timeout: 15000 });
  // 4) 창구 → 패널 → 카드 쓰기로 이동
  await w(() => window.__noonkkotWorld.teleport(300, 0.5, Math.PI));
  await p.waitForSelector("[data-prompt='post-desk']", { timeout: 10000 });
  await p.click("[data-prompt='post-desk']");
  await p.click("text=크리스마스 카드 쓰기");
  await p.waitForURL(/\/card\/new/);
  await p.waitForSelector("#message");
});

await step("걸어 다니는 마을: 예전 카드 링크는 그대로 열림", async () => {
  if (!cardUrl) throw new Error("no card url");
  const p = await page();
  await p.goto(cardUrl);
  await p.click('button[aria-label*="봉투 열기"]');
  await p.waitForSelector("text=From. 서준", { timeout: 8000 });
});

await step("서울 트리: 국기 오너먼트 → 나라 순위 → 답례 트리 만들기", async () => {
  const o = await page({ locale: "en-US" });
  await o.goto(base + "/tree/new?seoul=1");
  await o.waitForSelector("#country");
  await o.fill("#name", "Alex");
  await o.selectOption("#country", "US");
  await o.click("button[type=submit]");
  await o.waitForSelector("[data-ranking]");
  const v = await page({ locale: "en-US" });
  await v.goto(o.url());
  await v.click("text=Hang an ornament");
  await v.selectOption("#orn-country", "VN");
  await v.fill("#by", "Mai");
  await v.click("form button[type=submit]");
  await v.waitForSelector("[data-back-cta]");
  const rank = await v.textContent("[data-ranking]");
  if (!rank.includes("United States") || !rank.includes("Vietnam")) throw new Error("ranking: " + rank);
  await v.click("[data-back-cta] a");
  await v.waitForSelector("#country");
  if ((await v.inputValue("#country")) !== "VN") throw new Error("country not carried over");
  await v.fill("#name", "Mai");
  await v.click("button[type=submit]");
  await v.waitForSelector("[data-back-banner]");
});

await step("서울 카드: 영어 기본 템플릿 → 링크", async () => {
  const p = await page({ locale: "en-US" });
  await p.goto(base + "/card/new?seoul=1");
  if ((await p.inputValue("#tpl-lang")) !== "en") throw new Error("template lang not en");
  await p.click("[data-templates] button >> nth=0");
  await p.fill("#to", "Mom");
  await p.fill("#from", "Alex");
  await p.click("text=Create link");
  await shareUrl(p, "/card/1");
});

await step("서울 타입 테스트와 배지 링크", async () => {
  const p = await page({ locale: "en-US" });
  await p.goto(base + "/seoul/type");
  await p.click("[data-type-start]");
  for (let i = 0; i < 5; i++) await p.click(`[data-type-step='${i}'] button >> nth=0`);
  await p.waitForSelector("[data-type-result]");
  await p.evaluate(() => localStorage.setItem("noonkkot:world:v1", JSON.stringify({ stamps: ["gate", "tree"], flakes: [] })));
  await p.goto(base + "/seoul/quest");
  await p.waitForSelector("[data-zone='gate'][data-done='true']");
  await p.fill("#badge-name", "Alex");
  await p.click("text=Make badge link");
  const url = await shareUrl(p, "/badge/");
  await p.goto(url);
  await p.waitForSelector("text=Seoul spots 2/6");
});

await step("연말 모드: ?date=로 첫 화면 문구 전환(12/25 크리스마스, 12/31 연말 소원 마을, 1/1 새해 첫 소원)", async () => {
  const p = await page();
  await p.goto(base + "/?3d=0&lang=ko&date=2026-12-25");
  if (await p.$("[data-season-title]")) throw new Error("12/25에 연말 문구가 보임");
  await p.waitForSelector("text=올해 크리스마스는");
  await p.goto(base + "/?3d=0&date=2026-12-31");
  await p.waitForSelector("[data-season-title] >> text=연말 소원 마을");
  await p.waitForSelector("[data-newyear-countdown] >> text=2027년까지 3시간 0분");
  await p.goto(base + "/?3d=0&date=2027-01-01");
  await p.waitForSelector("[data-season-title] >> text=새해 첫 소원");
});

await step("소원등: 금칙어 거절 → 띄우기 → 링크로 받은 쪽에서 먼저 떠오름 → 포스터 1080x1920, 채팅 버튼은 숨김", async () => {
  const p = await page({ acceptDownloads: true });
  await p.addInitScript(() => localStorage.setItem("noonkkot:world:guide:v1", "1"));
  await p.goto(base + "/world?wish=1&date=2026-12-31&q=1");
  await p.waitForSelector("#lantern-wish", { timeout: 40000 });
  if (await p.$("[data-chat-button]")) throw new Error("채팅 주소 없이 채팅 버튼이 보임");
  await p.fill("#lantern-wish", "씨발 올해");
  await p.selectOption("#lantern-country", "KR");
  await p.click("[data-lantern-launch]");
  await p.waitForSelector("[data-lantern-error='banned']");
  await p.fill("#lantern-wish", "가족 모두 건강하기");
  await p.click("[data-lantern-launch]");
  const card = await p.waitForSelector("[data-lantern-card='mine']");
  const link = await card.getAttribute("data-lantern-link");
  if (!link?.startsWith("/lantern/")) throw new Error("소원등 링크 없음");
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem("noonkkot:lanterns:v1") || "[]").length);
  if (saved !== 1) throw new Error(`이 기기 저장 ${saved}개`);
  const [dl] = await Promise.all([p.waitForEvent("download", { timeout: 30000 }), p.click("[data-lantern-poster]")]);
  const stream = await dl.createReadStream();
  const chunks = [];
  for await (const c of stream) chunks.push(c);
  const png = Buffer.concat(chunks);
  if (png.readUInt32BE(16) !== 1080 || png.readUInt32BE(20) !== 1920) throw new Error(`포스터 크기 ${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`);
  const q = await page();
  await q.addInitScript(() => localStorage.setItem("noonkkot:world:guide:v1", "1"));
  await q.goto(base + link + "?q=1");
  await q.waitForSelector("[data-lantern-card='incoming'] >> text=가족 모두 건강하기", { timeout: 40000 });
  await q.click("[data-lantern-myturn]");
  await q.waitForSelector("[data-lantern-note]");
});

await browser.close();
if (errors.length) {
  failed++;
  console.log("페이지 오류:", errors);
}
console.log(failed ? `\n${failed}개 실패` : "\n모두 통과");
process.exit(failed ? 1 : 0);
