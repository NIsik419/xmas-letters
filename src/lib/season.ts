/**
 * 연말 모드(한국 시간 기준 날짜로 화면 문구를 바꿈).
 *   12월 1일~25일과 그 밖의 달: christmas(지금 크리스마스 문구)
 *   12월 26일~31일: yearend("연말 소원 마을")
 *   1월 1일~31일: newyear("새해 첫 소원")
 * 개발·검증용으로 ?date=2026-12-31 (또는 2026-12-31T23:50)을 붙이면 그 시각으로 미리 봅니다.
 */
export type Season = "christmas" | "yearend" | "newyear";

const KST_MS = 9 * 3600 * 1000;

export function kstParts(ms: number): { y: number; m: number; d: number; h: number; min: number } {
  const k = new Date(ms + KST_MS);
  return { y: k.getUTCFullYear(), m: k.getUTCMonth() + 1, d: k.getUTCDate(), h: k.getUTCHours(), min: k.getUTCMinutes() };
}

export function seasonAt(ms: number): Season {
  const { m, d } = kstParts(ms);
  if (m === 12 && d >= 26) return "yearend";
  if (m === 1) return "newyear";
  return "christmas";
}

/** 한국 시간 그 해 마지막 날 자정(다음 해 1월 1일 00:00 KST) */
export function newYearMidnight(ms: number): number {
  const { y, m } = kstParts(ms);
  const year = m === 1 ? y : y + 1;
  return Date.UTC(year, 0, 1, 0, 0, 0) - KST_MS;
}

/** 새해까지 남은 시간(분 단위). 지났으면 null. 12월 26일~31일에만 보여 줌 */
export function countdownToNewYear(ms: number): { days: number; hours: number; minutes: number; year: number } | null {
  if (seasonAt(ms) !== "yearend") return null;
  const target = newYearMidnight(ms);
  const left = target - ms;
  if (left <= 0) return null;
  const totalMin = Math.ceil(left / 60_000);
  return {
    days: Math.floor(totalMin / 1440),
    hours: Math.floor((totalMin % 1440) / 60),
    minutes: totalMin % 60,
    year: kstParts(target).y,
  };
}

/**
 * ?date= 값을 한국 시간 시각(ms)으로. 날짜만 주면 밤 분위기를 보려고 21:00으로 잡음.
 * 형식이 틀리거나 말이 안 되는 날짜면 null.
 */
export function parsePreviewDate(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(raw.trim());
  if (!m) return null;
  const [y, mo, d, h, mi] = [Number(m[1]), Number(m[2]), Number(m[3]), m[4] ? Number(m[4]) : 21, m[5] ? Number(m[5]) : 0];
  if (y < 2020 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null;
  const ms = Date.UTC(y, mo - 1, d, h, mi) - KST_MS;
  const back = kstParts(ms);
  if (back.m !== mo || back.d !== d) return null; // 2월 30일 같은 날짜
  return ms;
}

/** 서버와 브라우저가 같이 쓰는 요청 헤더 이름(미리보기 날짜를 proxy가 넣음) */
export const PREVIEW_HEADER = "x-preview-date";
