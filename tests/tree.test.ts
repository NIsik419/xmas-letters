import { describe, expect, it } from "vitest";
import { encodeState, MAX_ENCODED_LENGTH } from "@/lib/codec";
import {
  decodeTree, encodeTree, freeSlots, mergeTrees, ORNAMENTS, placeOrnament, removeOrnament,
  SLOTS, TREE_LIMITS, type Tree,
} from "@/lib/tree";

const base: Tree = { id: "abcd2345", name: "하늘", ornaments: [{ slot: 0, type: "star", by: "", message: "" }], lang: "ko" };

describe("tree", () => {
  it("has 13 ornament types (12 + flag)", () => {
    expect(ORNAMENTS).toHaveLength(13);
  });

  it("round-trips", () => {
    const t = placeOrnament(base, { slot: 3, type: "cane", by: "민수", message: "메리 크리스마스" });
    expect(decodeTree(encodeTree(t))).toEqual({ ok: true, value: t });
  });

  it("place and remove", () => {
    let t = placeOrnament(base, { slot: 5, type: "red", by: "", message: "" });
    expect(t.ornaments.map((o) => o.slot)).toEqual([0, 5]);
    t = removeOrnament(t, 0);
    expect(t.ornaments.map((o) => o.slot)).toEqual([5]);
    expect(freeSlots(t)).not.toContain(5);
  });

  it("rejects duplicate slots, bad ids, bad types", () => {
    expect(decodeTree(encodeState({ i: "abcd2345", n: "a", o: [[0, "star"], [0, "red"]] })).ok).toBe(false);
    expect(decodeTree(encodeState({ i: "AB", n: "a", o: [] })).ok).toBe(false);
    expect(decodeTree(encodeState({ i: "abcd2345", n: "a", o: [[0, "laser"]] })).ok).toBe(false);
    expect(decodeTree(encodeState({ i: "abcd2345", n: "a", o: [[99, "star"]] })).ok).toBe(false);
  });

  it("merges friend ornaments from separate links", () => {
    const a = placeOrnament(base, { slot: 4, type: "bell", by: "철수", message: "안녕" });
    const b = placeOrnament(base, { slot: 4, type: "gift", by: "영희", message: "반가워" });
    const m1 = mergeTrees(base, a);
    expect(m1.added).toBe(1);
    const m2 = mergeTrees(m1.tree, b);
    expect(m2.added).toBe(1);
    expect(m2.tree.ornaments).toHaveLength(3);
    // 같은 링크를 다시 열어도 중복되지 않음
    expect(mergeTrees(m2.tree, a).added).toBe(0);
    // 다른 트리는 합치지 않음
    expect(mergeTrees(base, { ...a, id: "zzzz2345" }).added).toBe(0);
  });

  it("a full tree with max messages fits the URL budget", () => {
    let t: Tree = { ...base, name: "가".repeat(TREE_LIMITS.name), ornaments: [] };
    SLOTS.forEach((_, i) => {
      t = placeOrnament(t, {
        slot: i,
        type: ORNAMENTS[i % 12].id,
        by: "가나다라마바사아자차".slice(0, TREE_LIMITS.by),
        message: Array.from({ length: TREE_LIMITS.message }, (_, k) => String.fromCharCode(0xac00 + ((i * 97 + k * 31) % 11000))).join(""),
      });
    });
    expect(encodeTree(t).length).toBeLessThan(MAX_ENCODED_LENGTH);
  });
});
