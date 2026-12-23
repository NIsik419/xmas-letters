import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from "lz-string";

/**
 * 서버 DB 없이 상태를 URL 한 조각(path segment)에 담기 위한 공용 인코더.
 * JSON → lz-string 압축 → URL 안전 문자열([A-Za-z0-9+\-$]).
 * 맨 앞 한 글자는 스키마 버전입니다(나중에 형식을 바꿔도 옛 링크를 구분하려고).
 */

export const CODEC_VERSION = "1";

/** 카카오톡·인스타 인앱 브라우저에서도 안전하게 열리는 길이 상한(경로 조각 기준). */
export const MAX_ENCODED_LENGTH = 4000;

export type DecodeError = "empty" | "too_long" | "bad_version" | "corrupt" | "invalid";

export type DecodeResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: DecodeError };

export function encodeState(value: unknown): string {
  return CODEC_VERSION + compressToEncodedURIComponent(JSON.stringify(value));
}

/** 압축 없이 원문 길이만 재는 대신, 실제 인코딩 결과 길이를 돌려줍니다. */
export function encodedLength(value: unknown): number {
  return encodeState(value).length;
}

export function decodeState<T>(
  raw: string | undefined | null,
  validate: (input: unknown) => T | null,
): DecodeResult<T> {
  if (!raw) return { ok: false, error: "empty" };
  let s = raw;
  // 일부 메신저가 경로를 퍼센트 인코딩해서 넘기는 경우를 되돌립니다.
  if (s.includes("%")) {
    try {
      s = decodeURIComponent(s);
    } catch {
      return { ok: false, error: "corrupt" };
    }
  }
  if (s.length > MAX_ENCODED_LENGTH) return { ok: false, error: "too_long" };
  if (s[0] !== CODEC_VERSION) return { ok: false, error: "bad_version" };
  let json: string | null = null;
  try {
    json = decompressFromEncodedURIComponent(s.slice(1));
  } catch {
    json = null;
  }
  if (!json) return { ok: false, error: "corrupt" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, error: "corrupt" };
  }
  const value = validate(parsed);
  if (value === null) return { ok: false, error: "invalid" };
  return { ok: true, value };
}

/** 사용자 입력 문자열 정리: 제어문자 제거, 앞뒤 공백 제거, 길이 자르기. */
export function cleanText(input: unknown, max: number, multiline = false): string {
  if (typeof input !== "string") return "";
  const ctrl = multiline ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g;
  let s = input.replace(ctrl, "");
  if (multiline) s = s.replace(/\n{3,}/g, "\n\n");
  s = s.trim();
  return Array.from(s).slice(0, max).join("");
}

export function textLength(s: string): number {
  return Array.from(s).length;
}

/** 짧은 무작위 id (트리 식별용). 보안 용도가 아닙니다. */
export function shortId(len = 8): string {
  const chars = "abcdefghijkmnpqrstuvwxyz23456789";
  let out = "";
  const arr = new Uint8Array(len);
  globalThis.crypto.getRandomValues(arr);
  for (const n of arr) out += chars[n % chars.length];
  return out;
}
