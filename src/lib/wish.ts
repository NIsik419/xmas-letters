import { cleanText, decodeState, encodeState, type DecodeResult } from "./codec";

export const WISH_STYLES = [
  { id: 0, name: "별빛" },
  { id: 1, name: "눈송이" },
  { id: 2, name: "촛불" },
] as const;

export const WISH_LIMITS = { name: 12, wish: 80 } as const;

export type Wish = { name: string; wish: string; style: 0 | 1 | 2 };

export function validateWish(input: unknown): Wish | null {
  if (!input || typeof input !== "object") return null;
  const w = input as { n?: unknown; w?: unknown; s?: unknown };
  const name = cleanText(w.n, WISH_LIMITS.name);
  const wish = cleanText(w.w, WISH_LIMITS.wish, true);
  const style = w.s === 0 || w.s === 1 || w.s === 2 ? w.s : null;
  if (!name || !wish || style === null) return null;
  return { name, wish, style };
}

export function encodeWish(w: Wish): string {
  return encodeState({ n: w.name, w: w.wish, s: w.style });
}

export function decodeWish(raw: string | undefined): DecodeResult<Wish> {
  return decodeState(raw, validateWish);
}
