// 공유 파일(src/lib/seoul/countries.ts)이 브라우저에서만 쓰는 저장소. Worker에서는 부르지 않음
declare var localStorage: { getItem(key: string): string | null; setItem(key: string, value: string): void };
