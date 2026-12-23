/** 새해 등불 축제 시간: 한국 시간 12월 31일 18시 ~ 1월 1일 24시 */
export function isNewYearWindow(now: Date): boolean {
  const kst = new Date(now.getTime() + 9 * 3600 * 1000);
  const m = kst.getUTCMonth();
  const d = kst.getUTCDate();
  const h = kst.getUTCHours();
  return (m === 11 && d === 31 && h >= 18) || (m === 0 && d === 1);
}
