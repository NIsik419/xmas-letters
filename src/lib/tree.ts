import { isCountry, rankCountries } from "./seoul/countries";
import { cleanText, decodeState, encodeState, type DecodeResult } from "./codec";
import type { Lang } from "@/i18n/config";

export const ORNAMENTS = [
  { id: "star" }, { id: "red" }, { id: "gold" }, { id: "blue" }, { id: "cane" }, { id: "bell" },
  { id: "gift" }, { id: "snowman" }, { id: "cookie" }, { id: "sock" }, { id: "flake" }, { id: "heart" },
  // 나라 국기 오너먼트(오너먼트의 country 색으로 그림). M4에서 추가
  { id: "flag" },
] as const;

export type OrnamentType = (typeof ORNAMENTS)[number]["id"];

/** 트리 SVG(viewBox 0 0 300 360) 위 오너먼트 자리. 위에서 아래로. */
export const SLOTS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 150, y: 92 },
  { x: 130, y: 122 }, { x: 172, y: 128 },
  { x: 112, y: 160 }, { x: 150, y: 152 }, { x: 190, y: 164 },
  { x: 96, y: 200 }, { x: 134, y: 192 }, { x: 170, y: 198 }, { x: 206, y: 204 },
  { x: 82, y: 244 }, { x: 118, y: 236 }, { x: 154, y: 240 }, { x: 190, y: 234 }, { x: 222, y: 248 },
  { x: 70, y: 288 }, { x: 108, y: 282 }, { x: 148, y: 290 }, { x: 190, y: 284 }, { x: 230, y: 292 },
];

export const TREE_LIMITS = { name: 12, by: 10, message: 30, ornaments: SLOTS.length } as const;

export type Ornament = {
  slot: number;
  type: OrnamentType;
  /** 빈 문자열이면 트리 주인이 단 오너먼트 */
  by: string;
  message: string;
  /** 단 사람의 나라(ISO 두 글자). 없으면 표시 안 함 */
  country?: string;
};

export type Tree = {
  id: string;
  name: string;
  ornaments: Ornament[];
  /** 만든 사람의 화면 언어(공유 미리보기 문구용). 옛 링크는 ko */
  lang: Lang;
  /** 주인의 나라(서울 트리) */
  country?: string;
  /** "Your First Christmas in Seoul" 트리 */
  seoul?: boolean;
};

type OrnamentWire = [number, OrnamentType, string, string, string] | [number, OrnamentType, string, string] | [number, OrnamentType];
/** c: 주인 나라, s: 서울 트리(1). 둘 다 있을 때만 넣어 옛 링크 모양은 그대로 */
type TreeWire = { i: string; n: string; o: OrnamentWire[]; l?: "en"; c?: string; s?: 1 };

export function isOrnamentType(x: unknown): x is OrnamentType {
  return ORNAMENTS.some((o) => o.id === x);
}

export function validateTree(input: unknown): Tree | null {
  if (!input || typeof input !== "object") return null;
  const w = input as Partial<TreeWire>;
  const id = typeof w.i === "string" && /^[a-z0-9]{4,16}$/.test(w.i) ? w.i : null;
  const name = cleanText(w.n, TREE_LIMITS.name);
  if (!id || !name) return null;
  const list = Array.isArray(w.o) ? w.o : [];
  if (list.length > TREE_LIMITS.ornaments) return null;
  const used = new Set<number>();
  const ornaments: Ornament[] = [];
  for (const item of list) {
    if (!Array.isArray(item)) return null;
    const [slot, type, by, message, country] = item as unknown[];
    if (typeof slot !== "number" || !Number.isInteger(slot) || slot < 0 || slot >= SLOTS.length) return null;
    if (!isOrnamentType(type)) return null;
    if (used.has(slot)) return null;
    used.add(slot);
    const o: Ornament = {
      slot,
      type,
      by: cleanText(by, TREE_LIMITS.by),
      message: cleanText(message, TREE_LIMITS.message),
    };
    if (isCountry(country)) o.country = country;
    ornaments.push(o);
  }
  const tree: Tree = { id, name, ornaments, lang: w.l === "en" ? "en" : "ko" };
  if (isCountry(w.c)) tree.country = w.c;
  if (w.s === 1) tree.seoul = true;
  return tree;
}

export function encodeTree(tree: Tree): string {
  const wire: TreeWire = {
    i: tree.id,
    n: tree.name,
    o: tree.ornaments.map((o): OrnamentWire =>
      o.country ? [o.slot, o.type, o.by, o.message, o.country] : o.by || o.message ? [o.slot, o.type, o.by, o.message] : [o.slot, o.type],
    ),
  };
  if (tree.lang === "en") wire.l = "en";
  if (tree.country) wire.c = tree.country;
  if (tree.seoul) wire.s = 1;
  return encodeState(wire);
}

export function decodeTree(raw: string | undefined): DecodeResult<Tree> {
  return decodeState(raw, validateTree);
}

export function treePath(tree: Tree): string {
  return `/tree/${encodeTree(tree)}`;
}

export function freeSlots(tree: Tree): number[] {
  const used = new Set(tree.ornaments.map((o) => o.slot));
  return SLOTS.map((_, i) => i).filter((i) => !used.has(i));
}

export function placeOrnament(tree: Tree, ornament: Ornament): Tree {
  if (ornament.slot < 0 || ornament.slot >= SLOTS.length) return tree;
  const rest = tree.ornaments.filter((o) => o.slot !== ornament.slot);
  return { ...tree, ornaments: [...rest, ornament].sort((a, b) => a.slot - b.slot) };
}

export function removeOrnament(tree: Tree, slot: number): Tree {
  return { ...tree, ornaments: tree.ornaments.filter((o) => o.slot !== slot) };
}

function sameOrnament(a: Ornament, b: Ornament) {
  return a.type === b.type && a.by === b.by && a.message === b.message && (a.country ?? "") === (b.country ?? "");
}

/**
 * 같은 트리(id 동일)의 두 상태를 합칩니다. 친구들이 각자 보낸 링크를 주인이 열 때
 * 기기에 저장된 트리에 새 오너먼트만 더하기 위해 씁니다.
 * - 이미 있는 오너먼트(종류·작성자·메시지가 같음)는 건너뜀
 * - 자리가 겹치면 빈 자리로 옮기고, 빈 자리가 없으면 버림
 */
export function mergeTrees(base: Tree, incoming: Tree): { tree: Tree; added: number } {
  if (base.id !== incoming.id) return { tree: base, added: 0 };
  let tree = base;
  let added = 0;
  for (const o of incoming.ornaments) {
    if (tree.ornaments.some((e) => sameOrnament(e, o))) continue;
    // 친구 오너먼트만 합칩니다. 주인 오너먼트는 주인 기기의 상태가 기준입니다.
    if (!o.by) continue;
    let slot = o.slot;
    if (tree.ornaments.some((e) => e.slot === slot)) {
      const free = freeSlots(tree);
      if (free.length === 0) continue;
      slot = free[0];
    }
    tree = placeOrnament(tree, { ...o, slot });
    added++;
  }
  return { tree, added };
}



/** 이 트리에 달린 나라 순위(주인 나라 포함) */
export function treeCountryRanking(tree: Tree) {
  return rankCountries([tree.country, ...tree.ornaments.map((o) => o.country)]);
}
