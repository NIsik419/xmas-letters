"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import CharCount from "@/components/CharCount";
import Ornament from "@/components/Ornament";
import CountrySelect from "@/components/seoul/CountrySelect";
import { getMyCountry, isCountry, setMyCountry } from "@/lib/seoul/countries";
import { cleanText, shortId, textLength } from "@/lib/codec";
import { listMyTrees, saveMyTree } from "@/lib/myTrees";
import { TREE_LIMITS, treePath, type Tree } from "@/lib/tree";
import { useI18n } from "@/i18n/client";

export default function TreeCreator() {
  const router = useRouter();
  const { t, lang } = useI18n();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<Tree[]>([]);
  const [seoul, setSeoul] = useState(false);
  const [country, setCountry] = useState("");
  const [back, setBack] = useState("");

  useEffect(() => {
    // 이 기기에 저장된 내 트리 목록·나라와 주소의 ?seoul=1&back=이름 은 마운트 후에만 읽을 수 있어요.
    /* eslint-disable react-hooks/set-state-in-effect */
    setMine(listMyTrees());
    const q = new URLSearchParams(window.location.search);
    if (q.get("seoul") === "1") setSeoul(true);
    const b = cleanText(q.get("back") ?? "", TREE_LIMITS.name);
    if (b) setBack(b);
    const c = q.get("c");
    setCountry(isCountry(c) ? c : getMyCountry() ?? "");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const n = cleanText(name, TREE_LIMITS.name);
    if (!n) return setError(t.tree.needName);
    if (textLength(name.trim()) > TREE_LIMITS.name) return setError(t.common.tooLong(TREE_LIMITS.name));
    setBusy(true);
    const tree: Tree = {
      id: shortId(),
      name: n,
      ornaments: [
        { slot: 0, type: "bell", by: "", message: "" },
        { slot: 12, type: "gold", by: "", message: "" },
      ],
      lang,
    };
    if (seoul) {
      tree.seoul = true;
      if (isCountry(country)) {
        tree.country = country;
        setMyCountry(country);
        // 주인 자리에 내 나라 국기를 하나 달아 둡니다
        tree.ornaments.push({ slot: 4, type: "flag", by: "", message: "", country });
      }
    }
    saveMyTree(tree);
    router.push(treePath(tree) + (back ? `?back=${encodeURIComponent(back)}` : ""));
  }

  return (
    <div className="grid gap-8">
      <form onSubmit={onSubmit} noValidate className="panel grid gap-4">
        <div>
          <div className="flex items-end justify-between">
            <label htmlFor="name" className="field-label">
              {t.tree.nameLabel}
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
            placeholder={t.tree.namePh}
            autoComplete="nickname"
            aria-invalid={!!error}
            aria-describedby="name-err"
          />
          <p id="name-err" className="mt-1 min-h-4 text-xs text-berry">{error}</p>
        </div>
        <label className="flex items-start gap-3 rounded-2xl bg-white/5 p-3">
          <input type="checkbox" className="mt-1 h-4 w-4 accent-[#ffcf70]" checked={seoul} onChange={(e) => setSeoul(e.target.checked)} data-seoul-toggle />
          <span>
            <span className="block text-sm font-semibold">{t.seoul.seoulTree}</span>
            <span className="block text-xs text-cream/60">{t.seoul.seoulTreeNote}</span>
          </span>
        </label>
        {seoul && <CountrySelect id="country" value={country} onChange={setCountry} label={t.seoul.countryLabel} />}
        <button type="submit" disabled={busy} className="btn-red h-14 text-lg">
          {busy ? t.tree.creating : t.tree.create}
        </button>
        <p className="text-xs leading-relaxed text-cream/55">
          {t.tree.howNote}
        </p>
      </form>

      {mine.length > 0 && (
        <section aria-labelledby="mine">
          <h2 id="mine" className="mb-3 text-base font-bold text-glow-soft">
            {t.tree.mineOnDevice}
          </h2>
          <ul className="grid gap-2">
            {mine.map((tr) => (
              <li key={tr.id}>
                <a href={treePath(tr)} className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3 hover:bg-white/10">
                  <Ornament type="star" size={26} />
                  <span className="flex-1 font-semibold">{t.tree.treeOf(tr.name)}</span>
                  <span className="text-xs text-cream/60">{t.tree.ornamentCount(tr.ornaments.length)}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
