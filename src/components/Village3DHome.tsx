"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import BellMusic from "./BellMusic";
import HomeShell from "./HomeShell";
import Ornament from "./Ornament";
import Sheet from "./Sheet";
import ShopSheet from "./ShopSheet";
import { SHOPS } from "@/config/shops";
import { listMyTrees } from "@/lib/myTrees";
import { initialQuality } from "@/lib/village3d/policy";
import { createVillage, type TargetId, type VillageController } from "@/lib/village3d/scene";
import { treePath, type Tree } from "@/lib/tree";
import { useI18n } from "@/i18n/client";

type Props = { forced: boolean; onFallback: () => void };

declare global {
  interface Window {
    /** E2E·디버그용 핸들 */
    __noonkkotVillage?: VillageController;
  }
}

export default function Village3DHome({ forced, onFallback }: Props) {
  const { t, lang } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctrlRef = useRef<VillageController | null>(null);
  const [target, setTarget] = useState<TargetId | null>(null);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [myTrees, setMyTrees] = useState<Tree[]>([]);
  const [hint, setHint] = useState(true);
  const fallbackRef = useRef(onFallback);
  useEffect(() => {
    fallbackRef.current = onFallback;
  }, [onFallback]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ctrl: VillageController;
    try {
      ctrl = createVillage(canvas, {
        shops: SHOPS,
        lang,
        reducedMotion,
        initialLevel: initialQuality(window.devicePixelRatio || 1, navigator.hardwareConcurrency),
        allowFallback: !forced,
        onTarget: (id) => {
          setHint(false);
          setTarget(id);
        },
        onFallback: () => fallbackRef.current(),
      });
    } catch {
      // WebGL 컨텍스트를 만들 수 없는 경우 등
      fallbackRef.current();
      return;
    }
    ctrlRef.current = ctrl;
    window.__noonkkotVillage = ctrl;
    // 첫 프레임이 그려진 뒤 준비 완료로 표시
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    const hintTimer = window.setTimeout(() => setHint(false), 9000);
    const onLost = (e: Event) => {
      e.preventDefault();
      fallbackRef.current();
    };
    canvas.addEventListener("webglcontextlost", onLost);
    return () => {
      cancelAnimationFrame(id);
      window.clearTimeout(hintTimer);
      canvas.removeEventListener("webglcontextlost", onLost);
      ctrl.dispose();
      ctrlRef.current = null;
      if (window.__noonkkotVillage === ctrl) delete window.__noonkkotVillage;
    };
  }, [forced, lang]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const open = useCallback((id: TargetId) => {
    setHint(false);
    ctrlRef.current?.focus(id);
    setTarget(id);
  }, []);

  const close = useCallback(() => {
    setTarget(null);
    ctrlRef.current?.home();
  }, []);

  useEffect(() => {
    if (target === "tree") {
      // 트리 패널을 열 때 이 기기에 저장된 내 트리 목록을 다시 읽습니다.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMyTrees(listMyTrees());
    }
  }, [target]);

  async function takePhoto() {
    const ctrl = ctrlRef.current;
    if (!ctrl || busy) return;
    setBusy(true);
    try {
      const blob = await ctrl.capture();
      const file = new File([blob], "noonkkot-village.png", { type: "image/png" });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] }) && typeof nav.share === "function") {
        try {
          await nav.share({ files: [file], title: t.v3d.shareTitle });
          setToast(t.v3d.shared);
          return;
        } catch (e) {
          if ((e as DOMException)?.name === "AbortError") return;
          // 공유가 막히면 저장으로 넘어갑니다.
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "noonkkot-village.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setToast(t.v3d.saved);
    } catch {
      setToast(t.v3d.failed);
    } finally {
      setBusy(false);
    }
  }

  const shop = target?.startsWith("shop:") ? SHOPS.find((s) => `shop:${s.id}` === target) ?? null : null;

  return (
    <div className="fixed inset-0 z-20 overflow-hidden bg-night-900" data-home-mode="3d">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full touch-none select-none"
        aria-label={t.v3d.canvasLabel}
        role="img"
      />
      <HomeShell loading={!ready} hideTitle={target !== null}>
        <Link href="/world" className="inline-flex min-h-10 items-center gap-2 rounded-full bg-cream px-4 text-sm font-semibold text-night-950 shadow-lg" data-enter-world>
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
            <circle cx="13" cy="4.5" r="2" fill="currentColor" />
            <path d="M9 21l2-6 3 2v4M8 11l3-3 3 2 3 1M11 8l-1 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t.world.enter}
        </Link>
        <Link href="/seoul" className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/20 bg-night-900/70 px-4 text-sm text-cream backdrop-blur" data-seoul-chip>
          <span aria-hidden>🇰🇷</span>
          {t.seoul.homeChip}
        </Link>
        <button type="button" onClick={takePhoto} disabled={busy} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/20 bg-night-900/70 px-4 text-sm text-cream backdrop-blur">
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
            <path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="12" cy="13" r="3.5" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
          {busy ? t.v3d.shooting : t.v3d.photo}
        </button>
        <BellMusic />
      </HomeShell>

      {/* 장면을 못 만지는 사람을 위한 바로가기(스크린리더·키보드) */}
      <div className="sr-only">
        <button type="button" onClick={() => open("post")}>{t.v3d.openPost}</button>
        <button type="button" onClick={() => open("tree")}>{t.v3d.openTree}</button>
        {SHOPS.map((s) => (
          <button key={s.id} type="button" onClick={() => open(`shop:${s.id}`)}>
            {t.v3d.openShop(s.name[lang])}
          </button>
        ))}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-[calc(13dvh+100px)] z-10 flex justify-center">
        {hint && ready && <span className="fade-up rounded-full bg-night-950/70 px-3 py-1.5 text-xs text-cream/85">{t.v3d.hint}</span>}
      </div>

      <Link
        href="/?3d=0"
        className="absolute right-3 top-[max(calc(env(safe-area-inset-top)+10px),12px)] z-10 rounded-full bg-night-950/60 px-3 py-1.5 text-xs text-cream/75"
      >
        {t.v3d.menu}
      </Link>

      <p aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-[calc(15dvh+130px)] z-30 flex justify-center px-6">
        {toast && <span className="fade-up rounded-full bg-night-950/90 px-4 py-2 text-sm text-cream shadow-lg">{toast}</span>}
      </p>

      <ShopSheet shop={shop} onClose={close} />

      <Sheet open={target === "tree"} title={t.v3d.treeTitle} onClose={close}>
        <div className="grid gap-4">
          <p className="text-sm leading-relaxed text-cream/75">
            {t.v3d.treeBody}
          </p>
          <Link href="/tree/new" className="btn-red h-13">
            {t.landing.makeTree}
          </Link>
          {myTrees.length > 0 && (
            <div>
              <div className="field-label">{t.tree.mineOnDevice}</div>
              <ul className="grid gap-2">
                {myTrees.map((tr) => (
                  <li key={tr.id}>
                    <a href={treePath(tr)} className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3 hover:bg-white/10">
                      <Ornament type="star" size={24} />
                      <span className="flex-1 font-semibold">{t.tree.treeOf(tr.name)}</span>
                      <span className="text-xs text-cream/60">{t.tree.ornamentCount(tr.ornaments.length)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Sheet>

      <Sheet open={target === "post"} title={t.v3d.postTitle} onClose={close}>
        <div className="grid gap-3">
          <p className="text-sm text-cream/75">{t.v3d.postAsk}</p>
          <Link href="/card/new" className="btn-primary h-13">
            {t.v3d.writeCard}
          </Link>
          <div className="grid grid-cols-2 gap-3">
            <Link href="/letter/new" className="btn-secondary">{t.v3d.sealed}</Link>
            <Link href="/wish" className="btn-secondary">{t.v3d.wishCard}</Link>
            <Link href="/santa" className="btn-secondary">{t.v3d.santa}</Link>
            <Link href="/village" className="btn-secondary">{t.v3d.map}</Link>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
