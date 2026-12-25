/**
 * 나라 목록(오너먼트 나라 표시·순위용). 국기 그림은 이모지 대신 단순한 색 띠로 직접 그려
 * 운영체제마다 다르게 보이거나 안 보이는 문제를 피합니다.
 *
 * 무늬: h 가로 띠, v 세로 띠, disc 바탕+원, nordic 북유럽 십자, canton 가로 띠+왼쪽 위 사각형,
 *       star 바탕+별, taegeuk 태극(바탕+위 빨강/아래 파랑 원), cross 바탕+가운데 십자
 */
export type FlagPattern = "h" | "v" | "disc" | "nordic" | "canton" | "star" | "taegeuk" | "cross";
export type Country = { code: string; en: string; ko: string; pattern: FlagPattern; colors: string[] };

export const COUNTRIES: readonly Country[] = [
  { code: "KR", en: "Korea", ko: "한국", pattern: "taegeuk", colors: ["#ffffff", "#cd2e3a", "#0047a0"] },
  { code: "US", en: "United States", ko: "미국", pattern: "canton", colors: ["#b22234", "#ffffff", "#3c3b6e"] },
  { code: "JP", en: "Japan", ko: "일본", pattern: "disc", colors: ["#ffffff", "#bc002d"] },
  { code: "CN", en: "China", ko: "중국", pattern: "star", colors: ["#de2910", "#ffde00"] },
  { code: "TW", en: "Taiwan", ko: "대만", pattern: "canton", colors: ["#fe0000", "#fe0000", "#000095"] },
  { code: "HK", en: "Hong Kong", ko: "홍콩", pattern: "disc", colors: ["#de2910", "#ffffff"] },
  { code: "VN", en: "Vietnam", ko: "베트남", pattern: "star", colors: ["#da251d", "#ffff00"] },
  { code: "TH", en: "Thailand", ko: "태국", pattern: "h", colors: ["#a51931", "#f4f5f8", "#2d2a4a", "#2d2a4a", "#f4f5f8", "#a51931"] },
  { code: "PH", en: "Philippines", ko: "필리핀", pattern: "h", colors: ["#0038a8", "#ce1126"] },
  { code: "ID", en: "Indonesia", ko: "인도네시아", pattern: "h", colors: ["#ce1126", "#ffffff"] },
  { code: "MY", en: "Malaysia", ko: "말레이시아", pattern: "canton", colors: ["#cc0001", "#ffffff", "#010066"] },
  { code: "SG", en: "Singapore", ko: "싱가포르", pattern: "h", colors: ["#ef3340", "#ffffff"] },
  { code: "IN", en: "India", ko: "인도", pattern: "h", colors: ["#ff9933", "#ffffff", "#138808"] },
  { code: "MN", en: "Mongolia", ko: "몽골", pattern: "v", colors: ["#c4272f", "#015197", "#c4272f"] },
  { code: "UZ", en: "Uzbekistan", ko: "우즈베키스탄", pattern: "h", colors: ["#0099b5", "#ffffff", "#1eb53a"] },
  { code: "KZ", en: "Kazakhstan", ko: "카자흐스탄", pattern: "disc", colors: ["#00afca", "#fec50c"] },
  { code: "NP", en: "Nepal", ko: "네팔", pattern: "disc", colors: ["#dc143c", "#003893"] },
  { code: "RU", en: "Russia", ko: "러시아", pattern: "h", colors: ["#ffffff", "#0039a6", "#d52b1e"] },
  { code: "AU", en: "Australia", ko: "호주", pattern: "canton", colors: ["#012169", "#012169", "#c8102e"] },
  { code: "NZ", en: "New Zealand", ko: "뉴질랜드", pattern: "canton", colors: ["#012169", "#012169", "#c8102e"] },
  { code: "CA", en: "Canada", ko: "캐나다", pattern: "v", colors: ["#d80621", "#ffffff", "#d80621"] },
  { code: "MX", en: "Mexico", ko: "멕시코", pattern: "v", colors: ["#006847", "#ffffff", "#ce1126"] },
  { code: "BR", en: "Brazil", ko: "브라질", pattern: "disc", colors: ["#009c3b", "#002776"] },
  { code: "AR", en: "Argentina", ko: "아르헨티나", pattern: "h", colors: ["#74acdf", "#ffffff", "#74acdf"] },
  { code: "CL", en: "Chile", ko: "칠레", pattern: "canton", colors: ["#ffffff", "#d52b1e", "#0039a6"] },
  { code: "GB", en: "United Kingdom", ko: "영국", pattern: "cross", colors: ["#012169", "#c8102e"] },
  { code: "IE", en: "Ireland", ko: "아일랜드", pattern: "v", colors: ["#169b62", "#ffffff", "#ff883e"] },
  { code: "FR", en: "France", ko: "프랑스", pattern: "v", colors: ["#0055a4", "#ffffff", "#ef4135"] },
  { code: "DE", en: "Germany", ko: "독일", pattern: "h", colors: ["#000000", "#dd0000", "#ffce00"] },
  { code: "IT", en: "Italy", ko: "이탈리아", pattern: "v", colors: ["#009246", "#ffffff", "#ce2b37"] },
  { code: "ES", en: "Spain", ko: "스페인", pattern: "h", colors: ["#aa151b", "#f1bf00", "#f1bf00", "#aa151b"] },
  { code: "NL", en: "Netherlands", ko: "네덜란드", pattern: "h", colors: ["#ae1c28", "#ffffff", "#21468b"] },
  { code: "SE", en: "Sweden", ko: "스웨덴", pattern: "nordic", colors: ["#006aa7", "#fecc00"] },
  { code: "NO", en: "Norway", ko: "노르웨이", pattern: "nordic", colors: ["#ba0c2f", "#00205b"] },
  { code: "FI", en: "Finland", ko: "핀란드", pattern: "nordic", colors: ["#ffffff", "#002f6c"] },
  { code: "PL", en: "Poland", ko: "폴란드", pattern: "h", colors: ["#ffffff", "#dc143c"] },
  { code: "TR", en: "Türkiye", ko: "튀르키예", pattern: "star", colors: ["#e30a17", "#ffffff"] },
  { code: "EG", en: "Egypt", ko: "이집트", pattern: "h", colors: ["#ce1126", "#ffffff", "#000000"] },
  { code: "NG", en: "Nigeria", ko: "나이지리아", pattern: "v", colors: ["#008751", "#ffffff", "#008751"] },
  { code: "ZA", en: "South Africa", ko: "남아프리카공화국", pattern: "h", colors: ["#de3831", "#007a4d", "#002395"] },
  { code: "XX", en: "Somewhere else", ko: "그 밖의 나라", pattern: "disc", colors: ["#2e7d57", "#8fb6ff"] },
];

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));

export function isCountry(x: unknown): x is string {
  return typeof x === "string" && BY_CODE.has(x);
}

export function countryOf(code: string | undefined): Country | undefined {
  return code ? BY_CODE.get(code) : undefined;
}

export function countryName(code: string | undefined, lang: "ko" | "en"): string {
  const c = countryOf(code);
  return c ? c[lang] : "";
}

/** 나라별 개수를 세어 많은 순(같으면 목록 순서)으로 */
export function rankCountries(codes: Array<string | undefined>): Array<{ code: string; count: number }> {
  const m = new Map<string, number>();
  for (const c of codes) if (c && BY_CODE.has(c)) m.set(c, (m.get(c) ?? 0) + 1);
  const order = (c: string) => COUNTRIES.findIndex((x) => x.code === c);
  return [...m.entries()].map(([code, count]) => ({ code, count })).sort((a, b) => b.count - a.count || order(a.code) - order(b.code));
}

/** 이 기기에서 고른 나라(다음에 다시 묻지 않게) */
const MY_COUNTRY = "noonkkot:my-country";
export function getMyCountry(): string | undefined {
  try {
    const v = globalThis.localStorage.getItem(MY_COUNTRY) ?? undefined;
    return isCountry(v) ? v : undefined;
  } catch {
    return undefined;
  }
}
export function setMyCountry(code: string) {
  try {
    if (isCountry(code)) globalThis.localStorage.setItem(MY_COUNTRY, code);
  } catch {
    // 저장이 막힌 브라우저는 무시
  }
}
