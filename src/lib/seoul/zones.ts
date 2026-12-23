/**
 * 3D 마을의 스탬프 6곳에 붙인 서울 스팟 이름. 실제 가게가 아니라 서울의 동네·광장 이름이고,
 * 마을 안 위치는 분위기만 빌린 것이에요(실제 지리와 다름).
 */
export type Zone = { id: string; ko: string; en: string; hintKo: string; hintEn: string; color: string };

export const ZONES: readonly Zone[] = [
  { id: "gate", ko: "광화문", en: "Gwanghwamun", hintKo: "마을 입구 아치 옆", hintEn: "By the village gate arch", color: "#c33f3f" },
  { id: "tree", ko: "서울광장", en: "Seoul Plaza", hintKo: "광장 큰 트리 뒤", hintEn: "Behind the big plaza tree", color: "#2e7d57" },
  { id: "post", ko: "명동", en: "Myeongdong", hintKo: "우체국 앞 거리", hintEn: "On the post office street", color: "#a33a34" },
  { id: "bridge", ko: "청계천", en: "Cheonggyecheon", hintKo: "서쪽 개울 다리 건너", hintEn: "Across the west creek bridge", color: "#4058b8" },
  { id: "carousel", ko: "잠실", en: "Jamsil", hintKo: "회전목마 앞", hintEn: "In front of the carousel", color: "#e0577a" },
  { id: "east", ko: "이태원", en: "Itaewon", hintKo: "동쪽 길 끝", hintEn: "At the end of the east street", color: "#b5892b" },
];

export function zoneName(id: string, lang: "ko" | "en") {
  const z = ZONES.find((x) => x.id === id);
  return z ? z[lang] : id;
}

/** 3D 마을 진행 상황(WorldView가 저장). 이 키는 WorldView의 SAVE_KEY와 같아야 합니다 */
export const WORLD_SAVE_KEY = "noonkkot:world:v1";

export function readWorldStamps(): string[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(WORLD_SAVE_KEY) || "{}");
    const ids = new Set(ZONES.map((z) => z.id));
    return Array.isArray(v.stamps) ? v.stamps.filter((x: unknown): x is string => typeof x === "string" && ids.has(x)) : [];
  } catch {
    return [];
  }
}
