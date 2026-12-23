import { describe, expect, it } from "vitest";
import { CARD_LIMITS, decodeCard, encodeCard, type Card } from "@/lib/card";
import { encodeState, MAX_ENCODED_LENGTH } from "@/lib/codec";
import { cardShareText } from "@/lib/shareText";

const card: Card = { design: "cozy", to: "지민", from: "서준", message: "올해도 고마웠어!\n내년에도 잘 부탁해.", lang: "ko" };

describe("card", () => {
  it("round-trips", () => {
    expect(decodeCard(encodeCard(card))).toEqual({ ok: true, value: card });
  });

  it("rejects unknown design or missing fields", () => {
    expect(decodeCard(encodeState({ v: "nope", t: "a", f: "b", m: "c" })).ok).toBe(false);
    expect(decodeCard(encodeState({ v: "snowy", t: "", f: "b", m: "c" })).ok).toBe(false);
  });

  it("truncates over-long fields instead of trusting the link", () => {
    const r = decodeCard(encodeState({ v: "snowy", t: "가".repeat(50), f: "b", m: "c" }));
    expect(r.ok && r.value.to.length).toBe(CARD_LIMITS.to);
  });

  it("max-length Korean card fits in the URL budget", () => {
    const big: Card = {
      design: "forest",
      to: "가".repeat(CARD_LIMITS.to),
      from: "나".repeat(CARD_LIMITS.from),
      message: Array.from({ length: CARD_LIMITS.message }, (_, i) => String.fromCharCode(0xac00 + ((i * 37) % 11000))).join(""),
      lang: "en",
    };
    expect(encodeCard(big).length).toBeLessThan(MAX_ENCODED_LENGTH);
  });

  it("share text names both people and is stable", () => {
    const t = cardShareText(card);
    expect(t).toContain("지민");
    expect(t).toContain("서준");
    expect(cardShareText(card)).toBe(t);
  });
});
