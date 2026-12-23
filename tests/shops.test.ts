import { describe, expect, it } from "vitest";
import { SHOPS } from "@/config/shops";

describe("village shops config", () => {
  it("has 6 shops with unique ids", () => {
    expect(SHOPS).toHaveLength(6);
    expect(new Set(SHOPS.map((s) => s.id)).size).toBe(6);
  });

  it("ships only placeholders (no made-up affiliate links)", () => {
    for (const s of SHOPS) for (const p of s.products) expect(p.url).toBeNull();
  });
});
