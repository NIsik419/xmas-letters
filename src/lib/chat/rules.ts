/**
 * 광장 채팅 안전장치 규칙. 서버(workers/chat)가 최종 판단하고, 프론트는 같은 함수로 미리 알려 주기만 합니다.
 * 외부 라이브러리 없이 순수 함수로만 둡니다(Worker와 브라우저 양쪽에서 실행).
 */
import type { ErrorCode } from "./protocol";

export const NICK_MIN = 2;
export const NICK_MAX = 12;
export const MESSAGE_MAX = 200;
export const HISTORY_MAX = 100;

/** 한 사람이 메시지 사이에 기다려야 하는 시간 */
export const MIN_INTERVAL_MS = 2000;
/** 이 시간 안에 */
export const BURST_WINDOW_MS = 10_000;
/** 이만큼 넘게 보내려고 하면(거절된 시도 포함) */
export const BURST_MAX_ATTEMPTS = 6;
/** 이 시간 동안 말하기를 막음 */
export const MUTE_MS = 30_000;
/** 같은 말을 다시 보낼 수 없는 시간 */
export const DUP_WINDOW_MS = 60_000;

/** 글자 수(이모지·한글 한 글자를 1로) */
export function charLength(s: string): number {
  return Array.from(s).length;
}

/** 보이지 않는 제어 문자 제거, 공백 정리, NFKC 정규화 */
export function normalizeText(s: string): string {
  return s
    .normalize("NFKC")
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g, "")
    .replace(/[\t\r\n]+/g, " ")
    .replace(/ {2,}/g, " ")
    .trim();
}

/**
 * 기본 금칙어(영어·한국어 욕설과 혐오 표현 일부). 비교는 squash()한 글자열 안에 들어 있는지로 합니다.
 * 운영하면서 늘릴 때는 이 목록에 소문자로 더하면 됩니다.
 * "시발"은 "시발점" 같은 보통 낱말과 겹쳐서 넣지 않았습니다.
 */
export const BANNED_WORDS: readonly string[] = [
  "fuck", "fuk", "shit", "bitch", "cunt", "nigger", "nigga", "faggot", "retard", "whore", "slut", "porn", "rape",
  "씨발", "씨바", "씨팔", "ㅅㅂ", "ㅆㅂ", "ㅆㅃ", "병신", "ㅂㅅ", "개새끼", "개새기", "개색기", "좆", "존나", "졸라",
  "지랄", "ㅈㄹ", "니애미", "느금마", "엠창", "섹스", "야동", "보지", "자지",
];

/** 닉네임으로 못 쓰는 낱말(운영자 사칭 방지) */
export const RESERVED_NICKS: readonly string[] = ["admin", "administrator", "system", "moderator", "운영자", "관리자", "시스템", "눈꽃우체국", "snowflakepost"];

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i" };

/** 금칙어 비교용: 소문자, 숫자·기호 바꿔 쓰기 되돌림, 글자·숫자 아닌 것 제거 */
export function squash(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[013457@$!]/g, (c) => LEET[c] ?? c)
    .replace(/[^\p{L}\p{N}]/gu, "");
}

/** 같은 말 반복 비교용: 대소문자·기호·띄어쓰기 차이는 같은 말로 봄 */
export function dupKey(s: string): string {
  return s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

let squashedBanned: string[] | null = null;

export function containsBanned(s: string, extra: readonly string[] = []): boolean {
  const q = squash(s);
  if (!q) return false;
  squashedBanned ??= BANNED_WORDS.map(squash).filter(Boolean);
  for (const w of squashedBanned) if (q.includes(w)) return true;
  for (const w of extra) if (w && q.includes(squash(w))) return true;
  return false;
}

const TLDS =
  "com|net|org|kr|io|me|ly|gg|xyz|co|app|dev|link|site|shop|info|to|tv|cc|biz|online|store|club|top|vip|cn|jp|ru|us|uk|ai|so|page|live|fun|win|bet|cash|click";
const LINK_RE = new RegExp(`(?:https?:\\/\\/|www\\.|\\b[a-z0-9-]+\\s?\\.\\s?(?:${TLDS})\\b)`, "i");

/** 링크처럼 보이는 것(주소, www., 도메인 모양) */
export function containsLink(s: string): boolean {
  return LINK_RE.test(s.normalize("NFKC"));
}

/**
 * 전화번호처럼 보이는 것: 숫자 9~15개가 구분자(-, ., 공백, 괄호) 하나씩만 끼고 이어지면서
 * +, 0, ( 로 시작하거나 - 로 묶여 있을 때. "100000000원" 같은 큰 숫자는 막지 않습니다.
 */
export function containsPhone(s: string): boolean {
  const t = s.normalize("NFKC");
  const runs = t.match(/[+(]?\d(?:[\s().-]{0,2}\d)+/g) ?? [];
  for (const run of runs) {
    const digits = run.replace(/\D/g, "");
    if (digits.length < 9 || digits.length > 15) continue;
    if (/^[+(0]/.test(run) || run.includes("-")) return true;
  }
  return false;
}

/** 메시지 내용 검사. 통과하면 null */
export function checkMessage(raw: unknown): ErrorCode | null {
  if (typeof raw !== "string") return "empty";
  const text = normalizeText(raw);
  if (!text) return "empty";
  if (charLength(text) > MESSAGE_MAX) return "length";
  if (containsLink(text)) return "link";
  if (containsPhone(text)) return "phone";
  if (containsBanned(text)) return "banned";
  return null;
}

const NICK_RE = /^[\p{L}\p{N}][\p{L}\p{N}_ .-]*$/u;

/** 닉네임 검사. 통과하면 null */
export function checkNick(raw: unknown): ErrorCode | null {
  if (typeof raw !== "string") return "nick_length";
  const nick = normalizeText(raw);
  const len = charLength(nick);
  if (len < NICK_MIN || len > NICK_MAX) return "nick_length";
  if (!NICK_RE.test(nick)) return "nick_chars";
  if (containsBanned(nick) || containsLink(nick) || containsPhone(nick)) return "nick_banned";
  const q = squash(nick);
  if (RESERVED_NICKS.some((r) => q.includes(squash(r)))) return "nick_banned";
  return null;
}

/** 한 사람의 보내기 기록(서버 메모리·소켓 첨부에 둠) */
export type RateState = {
  /** 마지막으로 보낸(통과한) 시각 */
  lastAt: number;
  /** 최근 시도 시각들(BURST_WINDOW_MS 안) */
  hits: number[];
  mutedUntil: number;
  lastText: string;
  lastTextAt: number;
};

export function emptyRate(): RateState {
  return { lastAt: 0, hits: [], mutedUntil: 0, lastText: "", lastTextAt: 0 };
}

export type RateResult = { ok: true; state: RateState } | { ok: false; code: "rate" | "muted" | "dup"; retryIn: number; state: RateState };

/**
 * 보내기 허용 여부. 시도할 때마다 hits에 남겨, 짧은 시간에 몰아 보내면(거절 포함) MUTE_MS 동안 막습니다.
 * text는 normalizeText를 거친 값.
 */
export function rateCheck(prev: RateState, now: number, text: string): RateResult {
  const hits = prev.hits.filter((h) => now - h < BURST_WINDOW_MS);
  hits.push(now);
  const state: RateState = { ...prev, hits };
  if (state.mutedUntil > now) return { ok: false, code: "muted", retryIn: state.mutedUntil - now, state };
  if (hits.length > BURST_MAX_ATTEMPTS) {
    state.mutedUntil = now + MUTE_MS;
    state.hits = [];
    return { ok: false, code: "muted", retryIn: MUTE_MS, state };
  }
  if (now - state.lastAt < MIN_INTERVAL_MS) return { ok: false, code: "rate", retryIn: MIN_INTERVAL_MS - (now - state.lastAt), state };
  const key = dupKey(text);
  if (key && key === state.lastText && now - state.lastTextAt < DUP_WINDOW_MS) {
    return { ok: false, code: "dup", retryIn: DUP_WINDOW_MS - (now - state.lastTextAt), state };
  }
  state.lastAt = now;
  state.lastText = key;
  state.lastTextAt = now;
  return { ok: true, state };
}

/** 위치 기록(서버가 연결마다 둠) */
export type PosState = { x: number; z: number; yaw: number; m: 0 | 1 | 2; in: boolean; at: number };
export type PosRate = { win: number; n: number };

export type PosCheck = { ok: true; p: PosState; rate: PosRate } | { ok: false; reason: "bad" | "bounds" | "rate" | "teleport"; rate: PosRate };

/**
 * 위치 업데이트 검사. 숫자가 아니거나 마을 밖이면 bad/bounds, 1초에 limit번 넘으면 rate,
 * 직전 위치에서 maxSpeed보다 빠르게 움직였으면 teleport. 처음 위치, 건물 안↔밖 전환은 거리 검사를 하지 않음.
 */
export function checkPos(
  raw: { x: unknown; z: unknown; yaw: unknown; m: unknown; in?: unknown },
  prev: PosState | undefined,
  rate: PosRate,
  now: number,
  o: { bound: number; perSec: number; maxSpeed: number; slack: number },
): PosCheck {
  const { x, z, yaw, m } = raw;
  if (typeof x !== "number" || typeof z !== "number" || typeof yaw !== "number" || !Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(yaw)) {
    return { ok: false, reason: "bad", rate };
  }
  if (m !== 0 && m !== 1 && m !== 2) return { ok: false, reason: "bad", rate };
  if (Math.abs(x) > o.bound || Math.abs(z) > o.bound) return { ok: false, reason: "bounds", rate };
  const r = now - rate.win >= 1000 ? { win: now, n: 0 } : { ...rate };
  if (r.n >= o.perSec) return { ok: false, reason: "rate", rate: r };
  r.n += 1;
  const inside = raw.in === true;
  if (prev && !prev.in && !inside) {
    const dt = Math.min(2, Math.max(0.1, (now - prev.at) / 1000));
    if (Math.hypot(x - prev.x, z - prev.z) > o.maxSpeed * dt + o.slack) return { ok: false, reason: "teleport", rate: r };
  }
  const round = (v: number) => Math.round(v * 100) / 100;
  const a = Math.atan2(Math.sin(yaw), Math.cos(yaw));
  return { ok: true, p: { x: round(x), z: round(z), yaw: round(a), m, in: inside, at: now }, rate: r };
}
