# CONTENT_KIT — Your First Christmas in Seoul

눈꽃우체국(Snowflake Post) 마일스톤 4 홍보용 콘텐츠 묶음입니다. 대상은 한국에 사는 외국인과 서울 크리스마스에 관심 있는 사람이고, KOIN의 커뮤니티·지도·AI 카메라·다국어 성격에 맞췄습니다.

> **플레이스홀더 규칙**: 실제 가게 정보, KOIN 링크, 수치(참여자 수 등)는 지어내지 않았습니다. 아래 `{{ }}` 자리는 게시 전에 채우세요.
>
> | 자리 | 뜻 |
> |---|---|
> | `{{SITE_URL}}` | 배포 주소 (예: Vercel 도메인) |
> | `{{SEOUL_URL}}` | `{{SITE_URL}}/seoul` |
> | `{{KOIN_APP_LINK}}` | KOIN 앱 설치 링크 |
> | `{{KOIN_MAP_LINK}}` | KOIN 서울 크리스마스 지도 링크 |
> | `{{KOIN_COMMUNITY_LINK}}` | KOIN 커뮤니티 링크 |
> | `{{KOIN_HANDLE}}` | KOIN 인스타·스레드 계정 |
> | `{{BGM}}` | 저작권 문제가 없는 배경음(직접 고르기) |
>
> 서비스 안 KOIN 버튼은 `src/config/koin.ts`의 `url`을 채우면 "준비 중"에서 실제 링크로 바뀝니다.

---

## 1. 한 줄 메시지

- **EN**: Your first Christmas in Seoul deserves a tree your friends from every country can decorate.
- **KO**: 서울에서 맞는 첫 크리스마스, 세계 친구들이 함께 꾸미는 트리로 남겨요.

## 2. 기능 ↔ 콘텐츠 연결

| 기능 | 주소 | 콘텐츠에서 보여 줄 장면 |
|---|---|---|
| 나라별 오너먼트 트리 + 나라 순위 | `/tree/new?seoul=1` | 국기 오너먼트가 하나씩 달리고 순위가 바뀌는 화면 |
| 서로 달아 주기(답례) | 친구 트리에 단 뒤 "Make my tree" | "내 트리에 달았으면 이제 네 트리에" 흐름 |
| 다국어 카드 템플릿 | `/card/new?seoul=1` | 언어를 바꾸면 같은 인사가 12개 언어로 |
| 9:16 스토리 포스터 | 트리·배지·타입·등불 화면의 "Make a story poster" | 포스터가 바로 스토리에 올라가는 장면 |
| 서울 스팟 스탬프 퀘스트 + 배지 | `/world` → `/seoul/quest` | 3D 마을을 걸으며 "Myeongdong" 팻말에서 스탬프 |
| 서울 크리스마스 타입 테스트 | `/seoul/type` | 결과 6종(명동 불빛 사냥꾼 등) |
| 새해 소원 등불 | `/seoul/lantern`, `/world?newyear=1` | 마을 하늘로 등불이 떠오르는 장면 |

---

## 3. 게시 일정 (한국 시간)

12/23은 이 문서를 만든 시각(오후 5시대) 뒤로 잡았어요.

| 날짜 | 시간 | 채널 | 내용 | 목표 |
|---|---|---|---|---|
| **12/23 (수)** | 19:00 | 인스타 릴스 | 릴스 A "Flag tree" | 첫 트리 만들기 |
| 12/23 | 20:30 | 스레드 | 글감 1 (EN/KO) | 댓글로 출신 나라 모으기 |
| 12/23 | 22:00 | 인스타 스토리 | 트리 포스터 예시 + 링크 스티커 `{{SEOUL_URL}}` | 클릭 |
| **12/24 (목)** | 11:00 | 인스타 캐러셀 | 캐러셀 "Seoul Christmas survival kit" | 저장·공유 |
| 12/24 | 15:00 | 스레드 | 글감 2, 3 | 타입 테스트 참여 |
| 12/24 | 18:00 | 인스타 릴스 | 릴스 B "Which Seoul Christmas are you?" | 타입 테스트 |
| 12/24 | 22:00 | 스토리 | 친구 트리 답례 장면 + "Hang one on mine" 질문 스티커 | 순환 |
| **12/25 (금)** | 10:00 | 스레드 | 글감 4 (메리 크리스마스 + 12개 언어 카드) | 카드 보내기 |
| 12/25 | 14:00 | 인스타 릴스 | 릴스 C "Walk a Seoul Christmas village" | 3D 마을·스탬프 |
| 12/25 | 20:00 | 스레드 | 글감 5 (나라 순위 자랑) | 순위 포스터 공유 |
| **12/31 (목)** | 12:00 | 스레드 | 글감 6 (새해 소원 등불 예고) | 등불 만들기 |
| 12/31 | 18:00 | 스토리 | "등불 축제 시작" + `{{SITE_URL}}/world` | 3D 마을 방문 |
| 12/31 | 23:30 | 스레드 | 글감 7 (카운트다운) | 등불 포스터 공유 |

> 3D 마을의 등불 축제는 한국 시간 12/31 18:00 ~ 1/1 자동으로 켜집니다. 미리 찍을 때는 `/world?newyear=1`.

---

## 4. 릴스 15초 대본 3개

공통: 세로 9:16, 화면 녹화는 휴대폰에서 `{{SITE_URL}}`을 열어 찍기. 자막은 영어 크게 + 한국어 작게. 배경음 `{{BGM}}`.

### 릴스 A — "Flag tree" (나라별 트리)

| 초 | 화면 | 자막 (EN / KO) |
|---|---|---|
| 0–2 | 빈 서울 트리, 카메라가 별로 줌 | **My first Christmas in Seoul 🎄** / 서울에서 맞는 첫 크리스마스 |
| 2–5 | 국기 오너먼트가 하나씩 달림(미국→베트남→일본) | **Friends from every country hang their flag** / 친구들이 자기 나라 국기를 달아 줘요 |
| 5–9 | "Countries on this tree" 순위 막대가 바뀜 | **Which country is winning? 🏆** / 어느 나라가 1등일까? |
| 9–12 | "Make my tree" 답례 버튼 → 친구 트리 생성 | **Then they make theirs. You hang one back.** / 이제 친구 차례, 답례로 달아 줘요 |
| 12–15 | 스토리 포스터 저장 화면 | **Link in bio · Make yours** / 프로필 링크에서 만들기 |

- 캡션(EN): `Your first Christmas in Seoul deserves a tree your friends from every country can decorate. Which flag should hang first? 👇`
- 캡션(KO): `서울 첫 크리스마스, 세계 친구들이 국기 오너먼트로 꾸며 주는 트리 🎄 첫 국기는 어느 나라? 👇`

### 릴스 B — "Which Seoul Christmas are you?" (타입 테스트)

| 초 | 화면 | 자막 |
|---|---|---|
| 0–2 | 질문 화면 "6 PM on Christmas Eve…" | **5 questions. 1 Seoul Christmas.** / 질문 5개, 나의 서울 크리스마스 |
| 2–6 | 답을 빠르게 탭(4개 장면 컷) | **Lights? Cafés? River? Hanok?** / 불빛? 카페? 한강? 한옥? |
| 6–11 | 결과 6종이 슬롯처럼 넘어가다 멈춤 | **Myeongdong Light Chaser · Seongsu Café Hopper · …** |
| 11–15 | 결과 포스터 | **Comment your type 👇** / 댓글로 타입 남기기 |

- 캡션(EN): `I got Han River Blanket Picnicker 🌉 What did you get? Test in bio.`
- 캡션(KO): `나는 한강 담요 피크닉러 🌉 당신은? 프로필 링크에서 테스트`

### 릴스 C — "Walk a Seoul Christmas village" (3D 마을 + 스탬프)

| 초 | 화면 | 자막 |
|---|---|---|
| 0–3 | 마을 입구에서 캐릭터가 걸어 들어감, 눈 내림 | **I built a tiny Seoul Christmas village** / 작은 서울 크리스마스 마을 |
| 3–7 | "Myeongdong" 팻말 앞 스탬프 반짝, 우체국 실내 진입 | **Stamp 6 Seoul spots** / 서울 스팟 6곳 스탬프 |
| 7–11 | 불꽃놀이 + 하늘 썰매 | **Fireworks every 75 seconds 🎆** / 75초마다 불꽃놀이 |
| 11–15 | 배지 카드 포스터 | **Get your Seoul badge · link in bio** / 배지 받으러 가기 |

- 캡션(EN): `Gwanghwamun → Myeongdong → Cheonggyecheon → Jamsil → Itaewon. Which spot is your favorite in real life?`
- 캡션(KO): `광화문 → 명동 → 청계천 → 잠실 → 이태원. 실제로 제일 좋아하는 곳은 어디예요?`

> 3D 마을 안 위치는 분위기만 빌린 것이라 실제 지리와 다르다는 점을 캡션에서 과장하지 않기.

---

## 5. 캐러셀 구성 — "Seoul Christmas survival kit for first-timers"

| 장 | 제목 (EN / KO) | 내용 | 이미지 |
|---|---|---|---|
| 1 | **Your First Christmas in Seoul** / 서울 첫 크리스마스 생존 키트 | 표지 | 남산 카드 디자인 + 눈 |
| 2 | **Say it in Korean** / 한국어로 인사하기 | "메리 크리스마스 (Meri Keuriseumaseu)", "새해 복 많이 받으세요 (Saehae bok mani badeuseyo)" | 다국어 카드 화면 |
| 3 | **Winter snacks to try** / 겨울 간식 | 호떡, 붕어빵, 떡볶이·어묵 (가게 이름 없이 음식만) | 일러스트 |
| 4 | **Where to see lights** / 불빛 보러 가기 | 동네 이름만: 명동, 서울광장, 청계천. 자세한 장소는 `{{KOIN_MAP_LINK}}` | 타입 결과 "Light Chaser" |
| 5 | **Read signs with AI camera** / 간판은 AI 카메라로 | KOIN AI 카메라 소개 자리 `{{KOIN_APP_LINK}}` | 자리표시자 |
| 6 | **Make a flag tree** / 국기 트리 만들기 | 세 단계: 만들기 → 링크 보내기 → 순위 보기 | 트리 순위 화면 |
| 7 | **Send a card home** / 고향에 카드 보내기 | 12개 언어 템플릿 | 카드 템플릿 화면 |
| 8 | **Find your people** / 서울에서 친구 찾기 | `{{KOIN_COMMUNITY_LINK}}` + 저장·공유 부탁 | 배지 카드 |

- 캡션(EN): `Save this for your first Seoul Christmas 🎄 Which tip helped most? Tag a friend spending their first winter here.`
- 캡션(KO): `서울에서 첫 겨울을 보내는 친구에게 보내 주세요 🎄 제일 도움이 된 팁은 몇 번?`

---

## 6. 스레드 글감 7개 (영어·한국어 병행)

**1. 출신 나라 모으기 (12/23)**
- EN: First Christmas in Seoul? Drop your country flag below 🌍 I'm making a tree where every country gets an ornament. {{SEOUL_URL}}
- KO: 서울에서 첫 크리스마스인가요? 댓글로 출신 나라를 남겨 주세요 🌍 나라마다 오너먼트가 달리는 트리를 만들고 있어요. {{SEOUL_URL}}

**2. 크리스마스 문화 차이 (12/24)**
- EN: In Korea, Christmas is a couples' holiday and New Year's is for family. What's it like where you're from?
- KO: 한국은 크리스마스가 연인의 날, 설과 새해가 가족의 날이라고 하죠. 여러분 나라는 어때요?

**3. 타입 테스트 (12/24)**
- EN: 5 questions to find your Seoul Christmas: Light Chaser, Café Hopper, Night Romantic, Carol Party-goer, Blanket Picnicker or Hanok Homebody? {{SITE_URL}}/seoul/type
- KO: 질문 5개로 알아보는 나의 서울 크리스마스. 불빛 사냥꾼, 카페 순례자, 야경 로맨티스트, 캐럴 파티러, 담요 피크닉러, 한옥 집순이·집돌이 중 무엇? {{SITE_URL}}/seoul/type

**4. 12개 언어 인사 (12/25)**
- EN: Merry Christmas in 12 languages from Seoul 🎄 Send one home in yours. {{SITE_URL}}/card/new?seoul=1
- KO: 서울에서 12개 언어로 메리 크리스마스 🎄 고향 말로 카드 한 장 보내 보세요. {{SITE_URL}}/card/new?seoul=1

**5. 나라 순위 자랑 (12/25)**
- EN: Show us your tree's country ranking 🏆 How many countries made it onto yours?
- KO: 내 트리의 나라 순위를 보여 주세요 🏆 몇 개 나라가 달렸나요?

**6. 새해 소원 등불 예고 (12/31)**
- EN: Tonight at 6 PM KST, the snowy village lights up with New Year wish lanterns 🏮 Write yours first: {{SITE_URL}}/seoul/lantern
- KO: 오늘 저녁 6시부터 눈꽃 마을 하늘에 새해 소원 등불이 떠올라요 🏮 미리 적어 두기: {{SITE_URL}}/seoul/lantern

**7. 카운트다운 (12/31)**
- EN: 30 minutes to 2027 in Seoul. One wish, one lantern. What's yours? 👇
- KO: 서울은 2027년까지 30분. 소원 하나, 등불 하나. 당신의 소원은? 👇

---

## 7. 댓글 유도 문구

- EN: "Which country should hang the next ornament? 👇" / KO: "다음 오너먼트는 어느 나라가 달아 줄까요? 👇"
- EN: "Comment your Seoul Christmas type and we'll guess where you're spending Christmas Eve." / KO: "타입을 댓글로 남기면 이브를 어디서 보낼지 맞혀 볼게요."
- EN: "Tag someone spending their first winter in Seoul ❄️" / KO: "서울에서 첫 겨울을 보내는 친구를 태그해 주세요 ❄️"
- EN: "How do you say Merry Christmas in your language?" / KO: "여러분 나라 말로 메리 크리스마스는?"
- EN: "Hang one on mine and I'll hang one back 🎄" / KO: "제 트리에 달아 주면 답례로 달아 드릴게요 🎄"
- EN: "Drop one word for your New Year wish 🏮" / KO: "새해 소원을 한 단어로 남겨 주세요 🏮"

## 8. 해시태그

`#FirstChristmasInSeoul #SeoulChristmas #서울크리스마스 #ExpatInKorea #KoreaLife #LivingInSeoul #눈꽃우체국 #SnowflakePost #KOIN`

## 9. 촬영·제작 체크리스트

- [ ] `{{ }}` 자리 모두 채우기 (특히 링크 스티커 주소)
- [ ] 화면 녹화 전 언어를 English로 (`?lang=en`) — 한국어 버전은 `?lang=ko`
- [ ] 3D 장면은 실제 휴대폰에서 녹화(헤드리스 캡처는 색이 다를 수 있음)
- [ ] 배경음은 저작권 확인된 것만
- [ ] 다른 사람의 트리·카드 링크는 본인 허락을 받고 화면에 노출
- [ ] 실제 가게 이름·가격은 KOIN 지도와 연결되기 전까지 언급하지 않기
