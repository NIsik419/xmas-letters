/**
 * 서울 크리스마스 타입 테스트. 질문 5개, 답마다 타입 점수를 더해 가장 높은 타입이 결과.
 * 추천 장소는 서울의 동네·명소 이름만(가게 이름·정보는 넣지 않음).
 */
type T = { ko: string; en: string };

export const TYPE_IDS = ["lights", "cafe", "romantic", "party", "river", "hanok"] as const;
export type TypeId = (typeof TYPE_IDS)[number];

export type SeoulType = {
  id: TypeId;
  emoji: string;
  colors: [string, string];
  name: T;
  desc: T;
  spots: T[];
};

export const TYPES: Record<TypeId, SeoulType> = {
  lights: {
    id: "lights",
    emoji: "✨",
    colors: ["#ffcf70", "#c9532f"],
    name: { ko: "명동 불빛 사냥꾼", en: "Myeongdong Light Chaser" },
    desc: {
      ko: "반짝이는 거리와 대형 트리 앞에서 사진 백 장은 기본. 크리스마스는 눈으로 먼저 즐기는 타입이에요.",
      en: "Glittering streets and giant trees are your thing. You enjoy Christmas with your eyes first, and a hundred photos later.",
    },
    spots: [
      { ko: "명동", en: "Myeongdong" },
      { ko: "서울광장", en: "Seoul Plaza" },
      { ko: "청계천", en: "Cheonggyecheon" },
    ],
  },
  cafe: {
    id: "cafe",
    emoji: "☕",
    colors: ["#e7c6a0", "#7a4f2f"],
    name: { ko: "성수 카페 순례자", en: "Seongsu Café Hopper" },
    desc: {
      ko: "시즌 한정 메뉴와 팝업을 찾아 골목을 누비는 타입. 따뜻한 잔 하나면 크리스마스 완성이에요.",
      en: "You hunt seasonal menus and pop-ups through side streets. One warm cup and your Christmas is complete.",
    },
    spots: [
      { ko: "성수", en: "Seongsu" },
      { ko: "연남", en: "Yeonnam" },
      { ko: "익선동", en: "Ikseon-dong" },
    ],
  },
  romantic: {
    id: "romantic",
    emoji: "🗼",
    colors: ["#b9a6ff", "#2b2f6e"],
    name: { ko: "남산 야경 로맨티스트", en: "Namsan Night Romantic" },
    desc: {
      ko: "도시를 내려다보는 높은 곳에서 조용히 한 해를 돌아보는 타입. 소중한 사람과 함께라면 더 좋아요.",
      en: "You like a high spot over the city to quietly look back on the year, ideally with someone special.",
    },
    spots: [
      { ko: "남산", en: "Namsan" },
      { ko: "낙산공원", en: "Naksan Park" },
      { ko: "북악스카이웨이", en: "Bukak Skyway" },
    ],
  },
  party: {
    id: "party",
    emoji: "🎶",
    colors: ["#ff8fb1", "#5b2a6e"],
    name: { ko: "홍대 캐럴 파티러", en: "Hongdae Carol Party-goer" },
    desc: {
      ko: "버스킹과 노래, 새 친구들. 크리스마스 이브는 밤새 즐겨야 하는 타입이에요.",
      en: "Buskers, music and new friends. For you, Christmas Eve is meant to last all night.",
    },
    spots: [
      { ko: "홍대", en: "Hongdae" },
      { ko: "이태원", en: "Itaewon" },
      { ko: "합정", en: "Hapjeong" },
    ],
  },
  river: {
    id: "river",
    emoji: "🌉",
    colors: ["#8fb6ff", "#13264f"],
    name: { ko: "한강 담요 피크닉러", en: "Han River Blanket Picnicker" },
    desc: {
      ko: "추워도 강바람과 다리 불빛이 좋은 타입. 따뜻한 간식과 담요 하나면 충분해요.",
      en: "Cold or not, you love the river breeze and bridge lights. Warm snacks and a blanket are all you need.",
    },
    spots: [
      { ko: "여의도 한강공원", en: "Yeouido Hangang Park" },
      { ko: "반포 한강공원", en: "Banpo Hangang Park" },
      { ko: "뚝섬", en: "Ttukseom" },
    ],
  },
  hanok: {
    id: "hanok",
    emoji: "🏮",
    colors: ["#ffb45c", "#6b2f2f"],
    name: { ko: "북촌 한옥 집순이·집돌이", en: "Bukchon Hanok Homebody" },
    desc: {
      ko: "북적임보다 고요한 골목과 따뜻한 방이 좋은 타입. 전통과 크리스마스를 같이 즐겨요.",
      en: "You'd pick quiet alleys and a warm room over crowds, mixing tradition with Christmas.",
    },
    spots: [
      { ko: "북촌", en: "Bukchon" },
      { ko: "서촌", en: "Seochon" },
      { ko: "인사동", en: "Insadong" },
    ],
  },
};

type Answer = { text: T; score: Partial<Record<TypeId, number>> };
export type Question = { q: T; answers: Answer[] };

export const QUESTIONS: Question[] = [
  {
    q: { ko: "크리스마스 이브 저녁 6시, 지금 어디에 있고 싶어요?", en: "6 PM on Christmas Eve. Where do you want to be?" },
    answers: [
      { text: { ko: "조명 가득한 번화가", en: "A busy street full of lights" }, score: { lights: 2, party: 1 } },
      { text: { ko: "아늑한 카페 창가", en: "By the window of a cozy café" }, score: { cafe: 2, hanok: 1 } },
      { text: { ko: "도시가 내려다보이는 곳", en: "Somewhere above the city" }, score: { romantic: 2, river: 1 } },
      { text: { ko: "음악이 흐르는 골목", en: "An alley with live music" }, score: { party: 2, cafe: 1 } },
    ],
  },
  {
    q: { ko: "서울 겨울 간식 하나만 고르면?", en: "Pick one Seoul winter snack." },
    answers: [
      { text: { ko: "호떡", en: "Hotteok" }, score: { lights: 1, hanok: 1 } },
      { text: { ko: "붕어빵", en: "Bungeoppang" }, score: { river: 2 } },
      { text: { ko: "시즌 한정 케이크", en: "A seasonal cake" }, score: { cafe: 2 } },
      { text: { ko: "따끈한 떡볶이와 어묵", en: "Hot tteokbokki and fish cake" }, score: { party: 1, river: 1 } },
    ],
  },
  {
    q: { ko: "크리스마스 사진을 찍는다면 배경은?", en: "Your Christmas photo backdrop?" },
    answers: [
      { text: { ko: "커다란 트리", en: "A giant tree" }, score: { lights: 2 } },
      { text: { ko: "기와지붕에 쌓인 눈", en: "Snow on hanok roofs" }, score: { hanok: 2 } },
      { text: { ko: "다리 위 불빛", en: "Lights on a bridge" }, score: { river: 2, romantic: 1 } },
      { text: { ko: "친구들 얼굴", en: "My friends' faces" }, score: { party: 2 } },
    ],
  },
  {
    q: { ko: "서울에서 보낸 올해, 한마디로?", en: "Your year in Seoul, in one word?" },
    answers: [
      { text: { ko: "설렘", en: "Exciting" }, score: { lights: 1, party: 1 } },
      { text: { ko: "발견", en: "Discovery" }, score: { cafe: 1, hanok: 1 } },
      { text: { ko: "성장", en: "Growth" }, score: { romantic: 1, river: 1 } },
      { text: { ko: "인연", en: "Connection" }, score: { party: 1, romantic: 1 } },
    ],
  },
  {
    q: { ko: "12월 31일 자정, 무엇을 하고 있을까요?", en: "Midnight on December 31. What are you doing?" },
    answers: [
      { text: { ko: "카운트다운 인파 속에서", en: "Counting down with the crowd" }, score: { lights: 2, party: 1 } },
      { text: { ko: "등불에 새해 소원 적기", en: "Writing a wish on a lantern" }, score: { hanok: 2, romantic: 1 } },
      { text: { ko: "강가에서 불꽃 보기", en: "Watching fireworks by the river" }, score: { river: 2 } },
      { text: { ko: "따뜻한 곳에서 친구와 수다", en: "Chatting with a friend somewhere warm" }, score: { cafe: 2 } },
    ],
  },
];

export function scoreType(picks: number[]): TypeId {
  const total: Record<TypeId, number> = { lights: 0, cafe: 0, romantic: 0, party: 0, river: 0, hanok: 0 };
  picks.forEach((a, qi) => {
    const s = QUESTIONS[qi]?.answers[a]?.score ?? {};
    for (const k of Object.keys(s) as TypeId[]) total[k] += s[k]!;
  });
  // 같은 점수면 TYPE_IDS 순서(결정적)
  return TYPE_IDS.reduce((best, id) => (total[id] > total[best] ? id : best), TYPE_IDS[0]);
}

export function isTypeId(x: unknown): x is TypeId {
  return typeof x === "string" && (TYPE_IDS as readonly string[]).includes(x);
}
