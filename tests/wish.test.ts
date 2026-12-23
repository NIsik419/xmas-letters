import { describe, expect, it } from "vitest";
import { encodeState } from "@/lib/codec";
import { decodeWish, encodeWish } from "@/lib/wish";

describe("wish", () => {
  it("round-trips and validates style", () => {
    const w = { name: "하늘", wish: "건강하게", style: 2 as const, lang: "ko" as const };
    expect(decodeWish(encodeWish(w))).toEqual({ ok: true, value: w });
    expect(decodeWish(encodeState({ n: "a", w: "b", s: 7 })).ok).toBe(false);
  });
});
