/** 이 기기에서 빈 소원의 개수만 셉니다(내용은 저장하지 않음). 3D 마을에서 등불로 띄우는 데 씀 */
const KEY = "noonkkot:wish-count:v1";

export function wishCount(): number {
  try {
    const n = Number(window.localStorage.getItem(KEY));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function addWish() {
  try {
    window.localStorage.setItem(KEY, String(wishCount() + 1));
  } catch {
    // 저장이 막힌 브라우저는 무시
  }
}
