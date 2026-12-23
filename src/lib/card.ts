import { cleanText, decodeState, encodeState, type DecodeResult } from "./codec";
import type { Lang } from "@/i18n/config";

/** 뒤의 세 개는 M4 서울 풍경. 새 디자인은 끝에만 더해 옛 링크와 맞춥니다 */
export const CARD_DESIGNS = [{ id: "snowy" }, { id: "cozy" }, { id: "forest" }, { id: "namsan" }, { id: "hanok" }, { id: "hanriver" }] as const;
export const SEOUL_DESIGNS: readonly CardDesign[] = ["namsan", "hanok", "hanriver"];

export type CardDesign = (typeof CARD_DESIGNS)[number]["id"];

export const CARD_LIMITS = { to: 20, from: 20, message: 300 } as const;

export type Card = {
  design: CardDesign;
  to: string;
  from: string;
  message: string;
  /** 만든 사람의 화면 언어. 공유 미리보기(OG) 문구 언어를 정합니다. 옛 링크는 ko. */
  lang: Lang;
};

/** URL에 담는 압축 형식: 키를 짧게. l은 en일 때만 넣어 옛 링크와 같은 모양을 유지 */
type CardWire = { v: CardDesign; t: string; f: string; m: string; l?: "en" };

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
  return { design: w.v, to, from, message, lang: w.l === "en" ? "en" : "ko" };
}

export function encodeCard(card: Card): string {
  const wire: CardWire = { v: card.design, t: card.to, f: card.from, m: card.message };
  if (card.lang === "en") wire.l = "en";
  return encodeState(wire);
}

export function decodeCard(raw: string | undefined): DecodeResult<Card> {
  return decodeState(raw, validateCard);
}

export function cardPath(card: Card): string {
  return `/card/${encodeCard(card)}`;
}
