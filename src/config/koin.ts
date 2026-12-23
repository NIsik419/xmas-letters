/**
 * KOIN 연결 자리표시자. 실제 링크·가게 정보는 지어내지 않았습니다.
 * TODO(KOIN): 앱 설치·지도·커뮤니티 링크가 정해지면 url을 채우세요. null이면 버튼이 "준비 중"으로 비활성화됩니다.
 */
export const KOIN_LINKS: Array<{ id: "app" | "map" | "community" | "camera"; ko: string; en: string; url: string | null }> = [
  { id: "map", ko: "서울 크리스마스 지도", en: "Seoul Christmas map", url: null },
  { id: "community", ko: "서울 외국인 커뮤니티", en: "Seoul expat community", url: null },
  { id: "camera", ko: "AI 카메라로 간판 번역", en: "AI camera sign translation", url: null },
  { id: "app", ko: "KOIN 앱 받기", en: "Get the KOIN app", url: null },
];
