import { describe, expect, it } from "vitest";
import { christmasKst, decodeLetter, encodeLetter, isUnlocked, letterYearFor, remaining } from "@/lib/letter";

describe("sealed letter", () => {
  it("unlocks at 2026-12-25 00:00 KST", () => {
    const t = christmasKst(2026);
    expect(new Date(t).toISOString()).toBe("2026-12-24T15:00:00.000Z");
    expect(isUnlocked({ year: 2026 }, t - 1)).toBe(false);
    expect(isUnlocked({ year: 2026 }, t)).toBe(true);
  });

  it("picks next year's Christmas after it passes", () => {
    expect(letterYearFor(Date.parse("2026-12-23T04:00:00Z"))).toBe(2026);
    expect(letterYearFor(Date.parse("2026-12-24T15:00:01Z"))).toBe(2027);
    expect(letterYearFor(Date.parse("2027-01-01T00:00:00Z"))).toBe(2027);
  });

  it("countdown math", () => {
    const r = remaining(90_061_000, 0);
    expect(r).toMatchObject({ days: 1, hours: 1, minutes: 1, seconds: 1 });
    expect(remaining(0, 10).total).toBe(0);
  });

  it("round-trips", () => {
    const l = { to: "엄마", from: "딸", message: "사랑해요", year: 2026, lang: "ko" as const };
    expect(decodeLetter(encodeLetter(l))).toEqual({ ok: true, value: l });
  });
});

describe("seal preview override", () => {
  it("only works in development (or with the explicit flag)", async () => {
    const { previewOverride } = await import("@/lib/letter");
    const env = process.env as Record<string, string | undefined>;
    const prev = env.NODE_ENV;
    env.NODE_ENV = "production";
    expect(previewOverride("open")).toBeNull();
    env.NODE_ENV = "development";
    expect(previewOverride("open")).toBe("open");
    expect(previewOverride(["locked"])).toBe("locked");
    expect(previewOverride("weird")).toBeNull();
    env.NODE_ENV = prev;
  });
});
