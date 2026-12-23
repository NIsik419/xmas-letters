import { cleanText, decodeState, encodeState, type DecodeResult } from "./codec";
import type { Lang } from "@/i18n/config";

export const WISH_STYLES = [{ id: 0 }, { id: 1 }, { id: 2 }] as const;

export const WISH_LIMITS = { name: 12, wish: 80 } as const;

/** style 3은 새해 소원 등불(M4). 소원 카드 만들기 화면의 고르기에는 0~2만 보입니다 */
export type WishStyle = 0 | 1 | 2 | 3;
export const NEW_YEAR_STYLE = 3 as const;
export type Wish = { name: string; wish: string; style: WishStyle; lang: Lang };

export function validateWish(input: unknown): Wish | null {
  if (!input || typeof input !== "object") return null;
  const w = input as { n?: unknown; w?: unknown; s?: unknown; l?: unknown };
  const name = cleanText(w.n, WISH_LIMITS.name);
  const wish = cleanText(w.w, WISH_LIMITS.wish, true);
  const style = w.s === 0 || w.s === 1 || w.s === 2 || w.s === 3 ? w.s : null;
  if (!name || !wish || style === null) return null;
  return { name, wish, style, lang: w.l === "en" ? "en" : "ko" };
}

export function encodeWish(w: Wish): string {
  return encodeState(w.lang === "en" ? { n: w.name, w: w.wish, s: w.style, l: "en" } : { n: w.name, w: w.wish, s: w.style });
}

export function decodeWish(raw: string | undefined): DecodeResult<Wish> {
  return decodeState(raw, validateWish);
}
