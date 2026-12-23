import { cleanText, decodeState, encodeState, type DecodeResult } from "../codec";
import type { Lang } from "@/i18n/config";
import { isCountry } from "./countries";
import { ZONES } from "./zones";

export const BADGE_LIMITS = { name: 12 } as const;

/** 배지 카드: 이름, 나라, 다녀온 서울 스팟(ZONES 순서의 비트) */
export type Badge = { name: string; country?: string; zones: string[]; lang: Lang };
type BadgeWire = { n: string; z: number; c?: string; l?: "en" };

export function validateBadge(input: unknown): Badge | null {
  if (!input || typeof input !== "object") return null;
  const w = input as Partial<BadgeWire>;
  const name = cleanText(w.n, BADGE_LIMITS.name);
  if (!name || typeof w.z !== "number" || !Number.isInteger(w.z) || w.z <= 0 || w.z >= 1 << ZONES.length) return null;
  const zones = ZONES.filter((_, i) => (w.z! >> i) & 1).map((z) => z.id);
  const b: Badge = { name, zones, lang: w.l === "en" ? "en" : "ko" };
  if (isCountry(w.c)) b.country = w.c;
  return b;
}

export function encodeBadge(b: Badge): string {
  const z = ZONES.reduce((acc, zone, i) => (b.zones.includes(zone.id) ? acc | (1 << i) : acc), 0);
  const wire: BadgeWire = { n: b.name, z };
  if (b.country) wire.c = b.country;
  if (b.lang === "en") wire.l = "en";
  return encodeState(wire);
}

export function decodeBadge(raw: string | undefined): DecodeResult<Badge> {
  return decodeState(raw, validateBadge);
}

export const badgePath = (b: Badge) => `/badge/${encodeBadge(b)}`;
