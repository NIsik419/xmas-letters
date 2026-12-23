import { describe, expect, it } from "vitest";
import { SHOPS, WORLD_SHOPS } from "@/config/shops";
import { BUILDINGS } from "@/lib/world/layout";

describe("village shops config", () => {
  it("has 6 shops with unique ids", () => {
    expect(SHOPS).toHaveLength(6);
    expect(new Set(SHOPS.map((s) => s.id)).size).toBe(6);
  });

  it("3D world has 9 shops, each with a building", () => {
    expect(WORLD_SHOPS).toHaveLength(9);
    expect(new Set(WORLD_SHOPS.map((s) => s.id)).size).toBe(9);
    for (const s of WORLD_SHOPS) expect(BUILDINGS.some((b) => b.shop === s.id)).toBe(true);
  });

  it("ships only placeholders (no made-up affiliate links)", () => {
    for (const s of WORLD_SHOPS) for (const p of s.products) expect(p.url).toBeNull();
  });
});
