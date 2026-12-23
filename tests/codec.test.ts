import { describe, expect, it } from "vitest";
import { cleanText, decodeState, encodeState, MAX_ENCODED_LENGTH } from "@/lib/codec";

const id = (x: unknown) => (x && typeof x === "object" ? (x as object) : null);

describe("codec", () => {
  it("round-trips Korean and emoji", () => {
    const v = { a: "메리 크리스마스 🎄", b: [1, 2, 3] };
    const enc = encodeState(v);
    expect(enc).toMatch(/^[A-Za-z0-9+\-$]+$/);
    expect(decodeState(enc, id)).toEqual({ ok: true, value: v });
  });

  it("accepts percent-encoded input", () => {
    const enc = encodeState({ a: "x" });
    expect(decodeState(encodeURIComponent(enc), id).ok).toBe(true);
  });

  it("reports empty / bad version / corrupt / too long", () => {
    expect(decodeState("", id)).toEqual({ ok: false, error: "empty" });
    expect(decodeState("9abc", id)).toEqual({ ok: false, error: "bad_version" });
    expect(decodeState("1@@@@", id)).toEqual({ ok: false, error: "corrupt" });
    expect(decodeState("1" + "A".repeat(MAX_ENCODED_LENGTH), id)).toEqual({ ok: false, error: "too_long" });
  });

  it("reports invalid when validator rejects", () => {
    expect(decodeState(encodeState(5), id)).toEqual({ ok: false, error: "invalid" });
  });

  it("cleans text", () => {
    expect(cleanText("  안녕\u0000하세요  ", 10)).toBe("안녕하세요");
    expect(cleanText("가나다라마", 3)).toBe("가나다");
    expect(cleanText("a\n\n\n\nb", 10, true)).toBe("a\n\nb");
    expect(cleanText("a\nb", 10)).toBe("ab");
    expect(cleanText(42, 10)).toBe("");
  });
});
