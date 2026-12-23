"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import CharCount from "@/components/CharCount";
import Ornament from "@/components/Ornament";
import { cleanText, shortId, textLength } from "@/lib/codec";
import { listMyTrees, saveMyTree } from "@/lib/myTrees";
import { TREE_LIMITS, treePath, type Tree } from "@/lib/tree";

export default function TreeCreator() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<Tree[]>([]);

  useEffect(() => {
    // 이 기기에 저장된 내 트리 목록(브라우저 저장소)은 마운트 후에만 읽을 수 있어요.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMine(listMyTrees());
  }, []);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const n = cleanText(name, TREE_LIMITS.name);
    if (!n) return setError("이름을 적어 주세요");
    if (textLength(name.trim()) > TREE_LIMITS.name) return setError(`${TREE_LIMITS.name}자까지 쓸 수 있어요`);
    setBusy(true);
    const tree: Tree = {
      id: shortId(),
      name: n,
      ornaments: [
        { slot: 0, type: "bell", by: "", message: "" },
        { slot: 12, type: "gold", by: "", message: "" },
      ],
    };
    saveMyTree(tree);
    router.push(treePath(tree));
  }

  return (
    <div className="grid gap-8">
      <form onSubmit={onSubmit} noValidate className="panel grid gap-4">
        <div>
          <div className="flex items-end justify-between">
            <label htmlFor="name" className="field-label">
              트리에 붙일 내 이름
            </label>
            <CharCount value={name} max={TREE_LIMITS.name} />
          </div>
          <input
            id="name"
            className="field text-lg"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            placeholder="예: 하늘"
            autoComplete="nickname"
            aria-invalid={!!error}
            aria-describedby="name-err"
          />
          <p id="name-err" className="mt-1 min-h-4 text-xs text-berry">{error}</p>
        </div>
        <button type="submit" disabled={busy} className="btn-red h-14 text-lg">
          {busy ? "트리 세우는 중…" : "내 트리 만들기"}
        </button>
        <p className="text-xs leading-relaxed text-cream/55">
          트리는 이 기기의 브라우저에 저장되고, 친구들은 링크로 들어와 오너먼트를 달아요. 친구가 돌려준 링크를 열면 새 오너먼트가 내 트리에 합쳐져요.
        </p>
      </form>

      {mine.length > 0 && (
        <section aria-labelledby="mine">
          <h2 id="mine" className="mb-3 text-base font-bold text-glow-soft">
            이 기기에 있는 내 트리
          </h2>
          <ul className="grid gap-2">
            {mine.map((t) => (
              <li key={t.id}>
                <a href={treePath(t)} className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3 hover:bg-white/10">
                  <Ornament type="star" size={26} />
                  <span className="flex-1 font-semibold">{t.name}님의 트리</span>
                  <span className="text-xs text-cream/60">오너먼트 {t.ornaments.length}개</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
