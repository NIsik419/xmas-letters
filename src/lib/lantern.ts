/**
 * 소원등(연말 모드). 소원 60자 + 나라(+ 선택 이름)를 링크에 담아 보냅니다. 서버에 저장하지 않습니다.
 * 금칙어·링크·전화번호는 광장 채팅과 같은 규칙(src/lib/chat/rules)으로 막습니다.
 */
import { decodeState, encodeState, type DecodeResult } from "./codec";
import { charLength, containsBanned, containsLink, containsPhone, normalizeText } from "./chat/rules";
import { countryOf, isCountry } from "./seoul/countries";
import type { Lang } from "@/i18n/config";

export const LANTERN_LIMITS = { wish: 60, name: 12 } as const;

export type WishLantern = { wish: string; country: string; name: string; lang: Lang };
type Wire = { w: string; c: string; n?: string; l?: "en" };

/** 광장 채팅 금칙어에 더해 소원등에서만 더 막는 말(채팅 서버 규칙은 건드리지 않음) */
const EXTRA_BANNED = ["fck", "fcuk", "sht"];

export type LanternError = "empty" | "length" | "banned" | "link" | "phone" | "name" | "country";

/** 입력 검사. 통과하면 null */
export function checkLantern(input: { wish: string; country: string; name?: string }): LanternError | null {
  const wish = normalizeText(input.wish ?? "");
  if (!wish) return "empty";
  if (charLength(wish) > LANTERN_LIMITS.wish) return "length";
  if (containsLink(wish)) return "link";
  if (containsPhone(wish)) return "phone";
  if (containsBanned(wish, EXTRA_BANNED)) return "banned";
  const name = normalizeText(input.name ?? "");
  if (name && (charLength(name) > LANTERN_LIMITS.name || containsBanned(name, EXTRA_BANNED) || containsLink(name) || containsPhone(name))) return "name";
  if (!(input.country === "XX" || isCountry(input.country))) return "country";
  return null;
}

function validate(x: unknown): WishLantern | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Partial<Wire>;
  if (typeof o.w !== "string" || typeof o.c !== "string") return null;
  const name = typeof o.n === "string" ? o.n : "";
  if (checkLantern({ wish: o.w, country: o.c, name })) return null;
  return { wish: normalizeText(o.w), country: o.c, name: normalizeText(name), lang: o.l === "en" ? "en" : "ko" };
}

export function encodeLantern(l: WishLantern): string {
  const wire: Wire = { w: normalizeText(l.wish), c: l.country };
  const name = normalizeText(l.name);
  if (name) wire.n = name;
  if (l.lang === "en") wire.l = "en";
  return encodeState(wire);
}

export function decodeLantern(raw: string | undefined): DecodeResult<WishLantern> {
  return decodeState<WishLantern>(raw, validate);
}

export function lanternPath(l: WishLantern): string {
  return `/lantern/${encodeLantern(l)}`;
}

/** 3D 등불 색: 나라 국기의 첫 번째 진한 색(흰색은 건너뜀) */
export function lanternColor(country: string): string {
  if (country === "XX") return "#ffb45c";
  const c = countryOf(country);
  const col = c?.colors.find((x) => !/^#f{3,6}$/i.test(x) && x.toLowerCase() !== "#ffffff") ?? "#ffb45c";
  return col;
}

/** 이 기기에서 띄운 소원등(최근 24개). 다른 사람에게는 보이지 않음 */
const KEY = "noonkkot:lanterns:v1";
export const SAVED_MAX = 24;

export function loadMyLanterns(): WishLantern[] {
  try {
    const arr = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown[];
    return Array.isArray(arr) ? arr.map((x) => validate(x)).filter((x): x is WishLantern => !!x) : [];
  } catch {
    return [];
  }
}

export function saveMyLantern(l: WishLantern): WishLantern[] {
  const list = [...loadMyLanterns(), l].slice(-SAVED_MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(list.map((x) => ({ w: x.wish, c: x.country, n: x.name || undefined, l: x.lang === "en" ? "en" : undefined }))));
  } catch {
    /* 저장이 막혀도 띄우기는 됨 */
  }
  return list;
}
