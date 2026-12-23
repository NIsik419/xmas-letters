import { decodeTree, encodeTree, type Tree } from "./tree";

/** 이 기기에서 만든(주인인) 트리를 localStorage에 보관합니다. 서버 저장 없음. */
const KEY = "noonkkot:my-trees:v1";

type Store = Record<string, string>; // id → encoded tree

function read(): Store {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? (parsed as Store) : {};
  } catch {
    return {};
  }
}

function write(store: Store) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // 저장 공간이 막힌 브라우저(사생활 보호 모드 등)에서는 조용히 무시
  }
}

export function getMyTree(id: string): Tree | null {
  const enc = read()[id];
  if (!enc) return null;
  const r = decodeTree(enc);
  return r.ok ? r.value : null;
}

export function saveMyTree(tree: Tree) {
  const store = read();
  store[tree.id] = encodeTree(tree);
  write(store);
}

export function listMyTrees(): Tree[] {
  return Object.values(read())
    .map((enc) => decodeTree(enc))
    .flatMap((r) => (r.ok ? [r.value] : []));
}
