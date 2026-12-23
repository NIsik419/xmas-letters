import { cleanText, decodeState, encodeState, type DecodeResult } from "./codec";
import type { Lang } from "@/i18n/config";

/**
 * 봉인 편지. 크리스마스(12/25 00:00 KST) 전에는 잠긴 화면을 보여 주는 "연출용" 봉인입니다.
 * 내용은 링크 안에 그대로 들어 있으므로 보안 장치가 아닙니다(README 참고).
 */

export const LETTER_LIMITS = { to: 20, from: 20, message: 500 } as const;

export type Letter = { to: string; from: string; message: string; year: number; lang: Lang };
type LetterWire = { t: string; f: string; m: string; y: number; l?: "en" };

export function validateLetter(input: unknown): Letter | null {
  if (!input || typeof input !== "object") return null;
  const w = input as Partial<LetterWire>;
  const to = cleanText(w.t, LETTER_LIMITS.to);
  const from = cleanText(w.f, LETTER_LIMITS.from);
  const message = cleanText(w.m, LETTER_LIMITS.message, true);
  const year = typeof w.y === "number" && Number.isInteger(w.y) && w.y >= 2024 && w.y <= 2100 ? w.y : null;
  if (!to || !from || !message || !year) return null;
  return { to, from, message, year, lang: w.l === "en" ? "en" : "ko" };
}

export function encodeLetter(l: Letter): string {
  const wire: LetterWire = { t: l.to, f: l.from, m: l.message, y: l.year };
  if (l.lang === "en") wire.l = "en";
  return encodeState(wire);
}

export function decodeLetter(raw: string | undefined): DecodeResult<Letter> {
  return decodeState(raw, validateLetter);
}

/** 해당 연도 12월 25일 00:00 KST(= 12월 24일 15:00 UTC)의 epoch ms */
export function christmasKst(year: number): number {
  return Date.UTC(year, 11, 24, 15, 0, 0);
}

/** 지금 시각 기준으로 편지에 쓸 연도: 12/25 00:00 KST가 지났으면 다음 해 */
export function letterYearFor(now: number): number {
  const kstYear = new Date(now + 9 * 3600_000).getUTCFullYear();
  return now >= christmasKst(kstYear) ? kstYear + 1 : kstYear;
}

export function isUnlocked(letter: Pick<Letter, "year">, now: number): boolean {
  return now >= christmasKst(letter.year);
}

export function remaining(target: number, now: number) {
  const ms = Math.max(0, target - now);
  const s = Math.floor(ms / 1000);
  return {
    total: ms,
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

/** 개발 모드에서만 ?preview=open|locked 로 잠금 상태를 강제로 볼 수 있습니다. */
export function previewOverride(param: string | string[] | undefined): "open" | "locked" | null {
  if (process.env.NODE_ENV !== "development" && process.env.NEXT_PUBLIC_ALLOW_SEAL_PREVIEW !== "1") {
    return null;
  }
  const v = Array.isArray(param) ? param[0] : param;
  return v === "open" || v === "locked" ? v : null;
}
