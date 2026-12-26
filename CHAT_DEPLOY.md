# 광장 채팅 배포 (Cloudflare Workers + Durable Objects)

프론트는 지금처럼 Vercel에 두고, 채팅 서버만 Cloudflare에 따로 올립니다.
채팅 서버 주소(`NEXT_PUBLIC_CHAT_WS_URL`)를 넣기 전까지는 채팅 버튼이 숨어 있어 지금 배포본은 그대로 동작합니다.

코드 위치: `workers/chat` (Worker 진입점 `src/index.ts`, 채팅방 `src/room.ts`, 설정 `wrangler.jsonc`)
규칙(글자 수, 도배 제한, 금칙어)은 프론트와 같이 쓰는 `src/lib/chat/rules.ts`에 있습니다.

---

## 0. 로컬에서 먼저 돌려 보기 (계정 없이)

```bash
cd workers/chat
npm install
npm test                 # Worker 단위 테스트(입장, 방송, 최근 100개, 도배, 금칙어, 길이, 관리자, 잠들기)
npm run dev              # http://127.0.0.1:8787 에 채팅 서버
```

다른 터미널에서 프론트를 채팅 주소와 함께 띄웁니다.

```bash
# 레포 루트
NEXT_PUBLIC_CHAT_WS_URL=ws://localhost:8787 npm run dev   # http://localhost:3000/world 오른쪽 위 "광장 채팅"
```

부하 테스트: `cd workers/chat && node scripts/load.mjs 200 ws://127.0.0.1:8787 http://localhost:3000`

> 로컬 개발 주소(localhost 3000/3100/3200)는 `workers/chat/.dev.vars`에서만 허용합니다. `npm run dev`가 처음 한 번 `.dev.vars.example`을 복사해 만들고, 다른 포트를 쓰면 `.dev.vars`에 더하세요. `wrangler.jsonc`의 `ALLOWED_ORIGINS`는 배포용 실제 사이트 주소만 둡니다.

---

## 1. Cloudflare 계정에서 Worker 배포하기

1. Cloudflare 계정을 만들고(무료 플랜으로 충분) 터미널에서 로그인합니다.
   ```bash
   cd workers/chat
   npm install
   npx wrangler login        # 브라우저가 열리면 계정으로 허용
   ```
2. `wrangler.jsonc`의 `ALLOWED_ORIGINS`를 실제 프론트 주소로 바꿉니다(쉼표로 여러 개).
   ```jsonc
   "vars": { "ALLOWED_ORIGINS": "https://<Vercel 프로젝트>.vercel.app,https://<회사 도메인>" }
   ```
   목록에 없는 사이트에서는 채팅에 붙을 수 없습니다. 목록을 비워 두면 localhost만 허용합니다.
3. (선택) 관리자 토큰을 secret으로 넣습니다. **코드나 wrangler.jsonc에 적지 마세요.**
   ```bash
   npx wrangler secret put ADMIN_TOKEN      # 긴 무작위 문자열을 붙여 넣기
   ```
   토큰이 없으면 관리자 주소는 404로 닫혀 있습니다.
4. 배포합니다.
   ```bash
   npx wrangler deploy
   ```
   처음 배포할 때 Durable Object(`ChatRoom`, SQLite 저장소)가 함께 만들어집니다. 끝나면 `https://noonkkot-chat.<계정 이름>.workers.dev` 같은 주소가 나옵니다.

## 2. workers.dev 주소로 먼저 테스트하기

```bash
curl https://noonkkot-chat.<계정 이름>.workers.dev/health          # ok
# 연결 5개로 입장·방송 확인(Origin은 ALLOWED_ORIGINS에 넣은 주소)
node scripts/load.mjs 5 wss://noonkkot-chat.<계정 이름>.workers.dev https://<Vercel 프로젝트>.vercel.app
```

프론트를 이 주소로 로컬에서 붙여 보려면 배포된 Worker의 ALLOWED_ORIGINS에 `http://localhost:3000`이 있어야 합니다(지금 설정에는 없음. 필요할 때만 잠깐 더해 다시 배포).

```bash
NEXT_PUBLIC_CHAT_WS_URL=wss://noonkkot-chat.<계정 이름>.workers.dev npm run dev
```

관리자 기능(토큰을 넣었을 때만):

```bash
H="Authorization: Bearer <ADMIN_TOKEN>"
curl -H "$H" https://<채팅 주소>/rooms/plaza/admin/stats                     # 접속자·메시지 수
curl -X DELETE -H "$H" https://<채팅 주소>/rooms/plaza/admin/messages/<메시지 id>
curl -X POST -H "$H" https://<채팅 주소>/rooms/plaza/admin/clear              # 방 비우기
```

메시지 id는 브라우저 개발자 도구의 WebSocket 프레임(`"type":"msg"`의 `m.id`)에서 볼 수 있습니다.

## 3. 회사 도메인 서브도메인(chat.도메인) 연결하기

조건: 회사 도메인의 DNS가 **Cloudflare에 등록된 영역(zone)** 이어야 합니다. 다른 곳(가비아, Route 53 등)에서 DNS를 관리 중이면 네임서버를 Cloudflare로 옮기거나, 그 전까지는 workers.dev 주소를 그대로 쓰세요.

방법 A (대시보드): Workers & Pages → `noonkkot-chat` → Settings → Domains & Routes → Add → **Custom domain** → `chat.<도메인>` 입력. DNS 레코드와 인증서는 Cloudflare가 만들어 줍니다.

방법 B (설정 파일): `wrangler.jsonc`에 더하고 다시 배포.
```jsonc
"routes": [{ "pattern": "chat.<도메인>", "custom_domain": true }]
```

연결 뒤 확인: `curl https://chat.<도메인>/health` → `ok`

## 4. Vercel에 NEXT_PUBLIC_CHAT_WS_URL 넣고 다시 배포하기

1. Vercel → 프로젝트 → Settings → Environment Variables
2. `NEXT_PUBLIC_CHAT_WS_URL` = `wss://chat.<도메인>` (또는 `wss://noonkkot-chat.<계정 이름>.workers.dev`), 환경은 Production(원하면 Preview도)
   - 주소 끝에 `/rooms/...`는 붙이지 않습니다. 앱이 `/rooms/plaza/ws`를 붙입니다.
   - `https://`가 아니라 `wss://`여야 합니다. 형식이 틀리면 채팅 버튼이 숨습니다.
3. Deployments → 최신 배포 → Redeploy. `NEXT_PUBLIC_` 값은 빌드할 때 들어가서 **다시 배포해야** 반영됩니다.
4. Preview 배포에서도 쓰려면 Preview 주소를 Worker의 `ALLOWED_ORIGINS`에 더해야 합니다.
5. 끄고 싶으면 이 변수를 지우고 다시 배포하면 됩니다(채팅 버튼이 사라지고 나머지는 그대로).

## 5. 무료 플랜 한도와, 닿으면 생기는 일

Cloudflare 문서 기준(2026년 12월 확인). 하루 한도는 **매일 오전 9시(한국 시간, 00:00 UTC)** 에 초기화됩니다.

| 항목 | 무료 한도 | 이 채팅에서 쓰이는 곳 |
|---|---|---|
| Worker 요청 | 하루 100,000건 | 채팅 연결(입장) 1번 = 1건, `/health`·관리자 호출 |
| Durable Object 요청 | 하루 100,000건 | 연결 1번 = 1건, 받은 메시지 20개 = 1건(보낸·방송 메시지는 무료) |
| Durable Object 시간 | 하루 13,000 GB-s | 잠들기(Hibernation) API를 써서 조용할 때는 거의 안 씀 |
| SQLite 쓰기 | 하루 100,000행 | 메시지 1개마다 최근 100개 목록 저장 1번 |
| SQLite 읽기 | 하루 5,000,000행 | 방이 깨어날 때 최근 목록 1번 |
| 저장 용량 | 계정 전체 5GB | 최근 100개만 남겨 수십 KB 수준 |
| CPU | 요청당 10ms(Worker) | 메시지 검사·방송은 짧음 |

대략 감 잡기:
- 메시지는 하루 약 10만 개까지(SQLite 쓰기 한도가 먼저 닿음).
- 입장(연결)은 하루 약 10만 번까지. 끊겼다 다시 붙는 것도 1번씩 셉니다.
- 접속 유지를 위해 브라우저가 40초마다 핑을 보냅니다. Cloudflare가 런타임에서 바로 답해 방을 깨우지 않지만, 받은 메시지로 세어지면 200명이 8시간 있을 때 하루 약 7,000건이 더해집니다(`src/lib/chat/client.ts`의 `PING_MS`로 조절).
- 마을 아바타: 채팅에 입장한 사람이 걷는 동안 위치를 보냅니다(서 있으면 보내지 않음). 들어오는 메시지 20개가 요청 1건이라, 50명 이하일 때 계속 걷는 한 사람이 시간당 약 1,440건입니다. 무료 플랜 하루 10만 건이면 계속 걷기 약 69시간 분량입니다. 사람이 많아지면 보내는 간격이 자동으로 늘어 한 사람당 건수가 줄어듭니다(`src/lib/chat/protocol.ts`의 `posIntervalMs`). 입장하지 않고 보기만 하는 사람은 몇 초에 한 번만 보냅니다. 급하면 `src/lib/chat/config.ts`의 `PRESENCE_ENABLED`를 false로 바꿔 아바타만 끌 수 있습니다(채팅은 그대로).

한도에 닿으면:
- Worker 요청 한도: 새 연결이 Cloudflare 1027 오류로 거절됩니다. 화면에서는 채팅이 "다시 연결하는 중…"으로 머물고(최대 30초 간격으로 재시도), **마을·카드·트리·편지는 그대로 동작**합니다.
- Durable Object 한도: 채팅방 작업이 오류로 실패할 수 있어 메시지 전송·입장이 안 됩니다. SQLite 읽기·쓰기 한도를 넘기면 그날은 방이 아예 시작되지 않습니다.
- 다음 날 오전 9시(한국 시간)에 저절로 풀립니다. 그 전에 풀려면 Workers Paid(월 5달러부터)로 올리면 됩니다(결제는 계정 주인이 직접).

부하 테스트 결과(로컬 wrangler dev, 방 하나): PROGRESS.md의 "광장 채팅"과 "마을 아바타 동기화" 항목을 보세요. 아바타 부하 테스트: `cd workers/chat && node scripts/presence-load.mjs 200 20 ws://127.0.0.1:8787 http://localhost:3000`

참고 문서: [Durable Objects 요금](https://developers.cloudflare.com/durable-objects/platform/pricing/), [Durable Objects 한도](https://developers.cloudflare.com/durable-objects/platform/limits/), [Workers 한도](https://developers.cloudflare.com/workers/platform/limits/)
