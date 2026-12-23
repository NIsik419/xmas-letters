import { cleanText, decodeState, encodeState, type DecodeResult } from "./codec";

export const CARD_DESIGNS = [
  { id: "snowy", name: "눈 내리는 밤", desc: "남색 밤하늘과 소복한 눈" },
  { id: "cozy", name: "벽난로 앞", desc: "따뜻한 주황 불빛과 체크무늬" },
  { id: "forest", name: "초록 숲", desc: "전나무 숲과 금빛 별" },
] as const;

export type CardDesign = (typeof CARD_DESIGNS)[number]["id"];

export const CARD_LIMITS = { to: 20, from: 20, message: 300 } as const;

export type Card = {
  design: CardDesign;
  to: string;
  from: string;
  message: string;
};

/** URL에 담는 압축 형식: 키를 짧게 */
type CardWire = { v: CardDesign; t: string; f: string; m: string };

export function isDesign(x: unknown): x is CardDesign {
  return CARD_DESIGNS.some((d) => d.id === x);
}

export function validateCard(input: unknown): Card | null {
  if (!input || typeof input !== "object") return null;
  const w = input as Partial<CardWire>;
  if (!isDesign(w.v)) return null;
  const to = cleanText(w.t, CARD_LIMITS.to);
  const from = cleanText(w.f, CARD_LIMITS.from);
  const message = cleanText(w.m, CARD_LIMITS.message, true);
  if (!to || !from || !message) return null;
  return { design: w.v, to, from, message };
}

export function encodeCard(card: Card): string {
  const wire: CardWire = { v: card.design, t: card.to, f: card.from, m: card.message };
  return encodeState(wire);
}

export function decodeCard(raw: string | undefined): DecodeResult<Card> {
  return decodeState(raw, validateCard);
}

export function cardPath(card: Card): string {
  return `/card/${encodeCard(card)}`;
}
