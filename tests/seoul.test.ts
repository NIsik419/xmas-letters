import { describe, expect, it } from "vitest";
import { CARD_DESIGNS, decodeCard, encodeCard, isDesign } from "@/lib/card";
import { COUNTRIES, isCountry, rankCountries } from "@/lib/seoul/countries";
import { CARD_TEMPLATES, templatesFor } from "@/lib/seoul/templates";
import { ZONES } from "@/lib/seoul/zones";
import { STAMPS } from "@/lib/world/layout";
import { decodeTree, encodeTree, mergeTrees, treeCountryRanking, type Tree } from "@/lib/tree";
import { MAX_ENCODED_LENGTH } from "@/lib/codec";

const base: Tree = { id: "abcd1234", name: "지민", ornaments: [{ slot: 0, type: "bell", by: "", message: "" }], lang: "ko" };

describe("countries", () => {
  it("has unique codes and a fallback", () => {
    expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(COUNTRIES.length);
    expect(isCountry("KR")).toBe(true);
    expect(isCountry("ZZ")).toBe(false);
    expect(isCountry("XX")).toBe(true);
  });

  it("ranks by count, ignoring unknown codes", () => {
    expect(rankCountries(["US", "KR", "US", undefined, "ZZ", "JP", "KR", "US"])).toEqual([
      { code: "US", count: 3 },
      { code: "KR", count: 2 },
      { code: "JP", count: 1 },
    ]);
  });
});

describe("Seoul tree links", () => {
  it("old-style trees encode exactly as before (no new keys)", () => {
    const enc = encodeTree(base);
    const r = decodeTree(enc);
    expect(r.ok && r.value).toEqual(base);
    // c·s가 없으면 압축 전 JSON에도 없음
    expect(enc).toBe(encodeTree({ ...base }));
  });

  it("round-trips owner country, seoul flag and ornament countries", () => {
    const t: Tree = {
      ...base,
      seoul: true,
      country: "US",
      ornaments: [
        { slot: 0, type: "flag", by: "", message: "", country: "US" },
        { slot: 5, type: "flag", by: "Mai", message: "Merry!", country: "VN" },
        { slot: 6, type: "red", by: "Ken", message: "", country: "JP" },
        { slot: 7, type: "gold", by: "Sora", message: "hi" },
      ],
    };
    const r = decodeTree(encodeTree(t));
    expect(r.ok && r.value).toEqual(t);
    expect(treeCountryRanking(t)).toEqual([
      { code: "US", count: 2 },
      { code: "JP", count: 1 },
      { code: "VN", count: 1 },
    ]);
  });

  it("drops an unknown country instead of rejecting the link", () => {
    const t: Tree = { ...base, ornaments: [{ slot: 3, type: "flag", by: "A", message: "", country: "ZZ" }] };
    const r = decodeTree(encodeTree(t));
    expect(r.ok && r.value.ornaments[0].country).toBeUndefined();
  });

  it("merging keeps two friends from different countries", () => {
    const owner: Tree = { ...base, seoul: true, country: "KR" };
    const a = { ...owner, ornaments: [...owner.ornaments, { slot: 4, type: "flag" as const, by: "Ann", message: "", country: "US" }] };
    const b = { ...owner, ornaments: [...owner.ornaments, { slot: 4, type: "flag" as const, by: "Ann", message: "", country: "CA" }] };
    const m1 = mergeTrees(owner, a);
    const m2 = mergeTrees(m1.tree, b);
    expect(m2.added).toBe(1);
    expect(m2.tree.ornaments.filter((o) => o.by === "Ann").map((o) => o.country).sort()).toEqual(["CA", "US"]);
  });

  it("a full Seoul tree still fits the URL budget", () => {
    const t: Tree = {
      ...base,
      name: "가".repeat(12),
      seoul: true,
      country: "KR",
      ornaments: Array.from({ length: 20 }, (_, i) => ({ slot: i, type: "flag" as const, by: "가".repeat(10), message: "나".repeat(30), country: COUNTRIES[i].code })),
    };
    expect(encodeTree(t).length).toBeLessThanOrEqual(MAX_ENCODED_LENGTH);
  });
});

describe("Seoul cards", () => {
  it("adds the Seoul designs after the old ones (old indexes unchanged)", () => {
    expect(CARD_DESIGNS.slice(0, 3).map((d) => d.id)).toEqual(["snowy", "cozy", "forest"]);
    for (const id of ["namsan", "hanok", "hanriver"]) expect(isDesign(id)).toBe(true);
    const r = decodeCard(encodeCard({ design: "hanok", to: "Mom", from: "Alex", message: "Merry Christmas from Seoul!", lang: "en" }));
    expect(r.ok && r.value.design).toBe("hanok");
  });

  it("templates default to English and every language has at least two lines", () => {
    expect(CARD_TEMPLATES[0].code).toBe("en");
    expect(templatesFor("nope").code).toBe("en");
    for (const l of CARD_TEMPLATES) {
      expect(l.lines.length).toBeGreaterThanOrEqual(2);
      for (const line of l.lines) expect(line.length).toBeLessThanOrEqual(300);
    }
  });
});

describe("Seoul zones", () => {
  it("names every stamp spot in the 3D village", () => {
    expect(ZONES.map((z) => z.id).sort()).toEqual(STAMPS.map((s) => s.id).sort());
  });
});
