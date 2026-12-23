"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Sheet from "../Sheet";
import ShopSheet from "../ShopSheet";
import DoorTransition, { type DoorPhase } from "./DoorTransition";
import Joystick from "./Joystick";
import WorldLoading from "./WorldLoading";
import { WORLD_SHOPS } from "@/config/shops";
import { useI18n } from "@/i18n/client";
import { listMyTrees } from "@/lib/myTrees";
import { treePath, type OrnamentType, type Tree } from "@/lib/tree";
import { wishCount } from "@/lib/wishLog";
import { createWorld, type Area, type Pose, type WorldController } from "@/lib/world/engine";
import { BUILDINGS, STAMPS, type Interactable } from "@/lib/world/layout";
import { initialWorldLevel } from "@/lib/world/quality";

declare global {
  interface Window {
    /** E2E·디버그용 핸들 */
    __noonkkotWorld?: WorldController;
  }
}

const SAVE_KEY = "noonkkot:world:v1";
type Saved = { stamps: string[]; flakes: number[] };

function loadSaved(): Saved {
  try {
    const v = JSON.parse(window.localStorage.getItem(SAVE_KEY) || "{}");
    return { stamps: Array.isArray(v.stamps) ? v.stamps.filter((x: unknown) => typeof x === "string") : [], flakes: Array.isArray(v.flakes) ? v.flakes.filter((x: unknown) => Number.isInteger(x)) : [] };
  } catch {
    return { stamps: [], flakes: [] };
  }
}
function save(s: Saved) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    // 저장이 막힌 브라우저는 무시
  }
}

function ornamentsOf(trees: Tree[]): OrnamentType[] {
  const t = trees[0];
  if (!t) return [];
  return [...t.ornaments].sort((a, b) => a.slot - b.slot).map((o) => o.type);
}

type SheetKind = { kind: "shop"; id: string } | { kind: "post" } | { kind: "tree" } | { kind: "santa" } | null;
const POSES: Pose[] = ["none", "wave", "cheer", "peace", "sit"];
const FLAKES_TOTAL = 24;

export default function WorldView({ onFail }: { onFail: () => void }) {
  const { t, lang } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fadeRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<WorldController | null>(null);
  const savedRef = useRef<Saved>({ stamps: [], flakes: [] });
  const [ready, setReady] = useState(false);
  const [loadPct, setLoadPct] = useState(28);
  const [showLoad, setShowLoad] = useState(true);
  const [door, setDoor] = useState<{ phase: DoorPhase; target: Area }>({ phase: "idle", target: "out" });
  const [near, setNear] = useState<Interactable | null>(null);
  const [area, setArea] = useState<Area>("out");
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [toast, setToast] = useState("");
  const [stamps, setStamps] = useState(0);
  const [flakes, setFlakes] = useState(0);
  const [photo, setPhoto] = useState(false);
  const [pose, setPose] = useState<Pose>("none");
  const [busy, setBusy] = useState(false);
  const [touch, setTouch] = useState(false);
  const [run, setRun] = useState(false);
  const [slow, setSlow] = useState(false);
  const [fps, setFps] = useState("");
  const [myTrees, setMyTrees] = useState<Tree[]>([]);
  const failRef = useRef(onFail);
  useEffect(() => {
    failRef.current = onFail;
  }, [onFail]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const small = Math.min(window.innerWidth, window.innerHeight) < 600;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const params = new URLSearchParams(window.location.search);
    const debug = params.has("debug");
    const q = params.get("q");
    const fixedLevel = q !== null && /^[0-4]$/.test(q) ? Number(q) : undefined;
    const saved = loadSaved();
    savedRef.current = saved;
    const trees = listMyTrees();
    let hideTimer = 0;
    let ctrl: WorldController;
    try {
      ctrl = createWorld(canvas, {
        lang,
        reducedMotion,
        initialLevel: initialWorldLevel({ coarse, small, dpr: window.devicePixelRatio || 1, cores: navigator.hardwareConcurrency }),
        fixedLevel,
        desktop: !coarse && !small,
        label: (id) => (id === "post" ? t.v3d.postTitle : WORLD_SHOPS.find((s) => s.id === id)?.name[lang] ?? id),
        ornaments: ornamentsOf(trees),
        stampsDone: saved.stamps,
        collected: saved.flakes,
        wishes: wishCount(),
        fadeEl: fadeRef.current,
        onProgress: (pct) => setLoadPct(pct),
        onDoorTransition: (phase, target) => setDoor({ phase, target }),
        onReady: () => {
          setLoadPct(100);
          setReady(true);
          hideTimer = window.setTimeout(() => setShowLoad(false), reducedMotion ? 0 : 320);
        },
        onNear: setNear,
        onInteract: (it) => {
          if (it.kind === "shop" && it.shop) setSheet({ kind: "shop", id: it.shop });
          else if (it.kind === "post") setSheet({ kind: "post" });
          else if (it.kind === "tree") setSheet({ kind: "tree" });
          else if (it.kind === "santa") setSheet({ kind: "santa" });
        },
        onStamp: (id, n, total) => {
          if (!savedRef.current.stamps.includes(id)) savedRef.current.stamps.push(id);
          save(savedRef.current);
          setStamps(n);
          setToast(t.world.stampGot(n, total));
        },
        onCollect: (i, n, total) => {
          if (!savedRef.current.flakes.includes(i)) savedRef.current.flakes.push(i);
          save(savedRef.current);
          setFlakes(n);
          setToast(t.world.flakeGot(n, total));
        },
        onCelebrate: () => window.setTimeout(() => setToast(t.world.celebrate), 1600),
        onArea: setArea,
        onFps: debug ? (f, l) => setFps(t.world.fps(Math.round(f), l)) : undefined,
        onSlow: () => setSlow(true),
      });
    } catch {
      failRef.current();
      return;
    }
    ctrlRef.current = ctrl;
    window.__noonkkotWorld = ctrl;
    // 저장된 진행 상황과 입력 방식은 브라우저에서만 알 수 있어 여기서 맞춥니다.
    /* eslint-disable react-hooks/set-state-in-effect */
    setStamps(saved.stamps.filter((s) => STAMPS.some((x) => x.id === s)).length);
    setFlakes(saved.flakes.length);
    setTouch(coarse);
    /* eslint-enable react-hooks/set-state-in-effect */
    const onLost = (e: Event) => {
      e.preventDefault();
      failRef.current();
    };
    canvas.addEventListener("webglcontextlost", onLost);
    return () => {
      window.clearTimeout(hideTimer);
      canvas.removeEventListener("webglcontextlost", onLost);
      ctrl.dispose();
      ctrlRef.current = null;
      if (window.__noonkkotWorld === ctrl) delete window.__noonkkotWorld;
    };
    // 언어가 바뀌면 간판·말풍선을 다시 그리도록 새로 만듭니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    ctrlRef.current?.setInputEnabled(sheet === null);
    if (sheet?.kind === "tree") {
      // 트리 패널을 열 때 이 기기에 저장된 내 트리를 다시 읽어 3D 트리에도 반영합니다.
      const trees = listMyTrees();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMyTrees(trees);
      ctrlRef.current?.setOrnaments(ornamentsOf(trees));
    }
  }, [sheet]);

  const close = useCallback(() => setSheet(null), []);

  function promptLabel(it: Interactable): string {
    if (it.kind === "exit") return t.world.exit;
    if (it.kind === "tree") return t.world.lookTree;
    if (it.kind === "santa") return t.world.talkSanta;
    if (it.kind === "post") return area === "out" ? t.world.enterPost : t.world.useDesk;
    const shop = WORLD_SHOPS.find((s) => s.id === it.shop);
    const name = shop?.name[lang] ?? "";
    const hasRoom = BUILDINGS.some((b) => b.id === it.id && b.interior);
    return area === "out" && hasRoom ? t.world.enterShop(name) : t.world.lookShop(name);
  }

  function lantern() {
    ctrlRef.current?.launchLantern();
    setToast(t.world.lanternUp);
    setSheet(null);
  }

  function togglePhoto(on: boolean) {
    setPhoto(on);
    setPose("none");
    ctrlRef.current?.setPhotoMode(on);
    ctrlRef.current?.setInputEnabled(!on);
  }

  async function shoot() {
    const ctrl = ctrlRef.current;
    if (!ctrl || busy) return;
    setBusy(true);
    try {
      const blob = await ctrl.capture();
      const file = new File([blob], "noonkkot-world.png", { type: "image/png" });
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] }) && typeof nav.share === "function") {
        try {
          await nav.share({ files: [file], title: t.v3d.shareTitle });
          setToast(t.v3d.shared);
          return;
        } catch (e) {
          if ((e as DOMException)?.name === "AbortError") return;
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "noonkkot-world.png";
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

  const shop = sheet?.kind === "shop" ? WORLD_SHOPS.find((s) => s.id === sheet.id) ?? null : null;
  const pill = "pointer-events-auto rounded-full bg-night-950/65 px-3 py-1.5 text-xs text-cream/85 backdrop-blur";

  return (
    <div className="fixed inset-0 z-20 overflow-hidden bg-night-900" data-world="3d" data-area={area}>
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full touch-none select-none" aria-label={t.world.canvasLabel} role="img" />
      <div ref={fadeRef} className="pointer-events-none absolute inset-0 z-40 bg-night-950 opacity-0" aria-hidden />
      <DoorTransition phase={door.phase} target={door.target} />
      {showLoad && <WorldLoading progress={loadPct} fading={ready} />}

      {!photo && (
        <>
          {/* 위: 처음으로, 모은 것, 사진 모드 */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 px-3" style={{ paddingTop: "max(calc(env(safe-area-inset-top) + 10px), 12px)" }}>
            <div className="flex flex-col items-start gap-2">
              <Link href="/" className={pill}>
                ← {t.world.home}
              </Link>
              <span className={pill} data-counter="stamps">
                {t.world.stamps} {stamps}/{STAMPS.length} · {t.world.flakes} {flakes}/{FLAKES_TOTAL}
              </span>
              {fps && <span className={pill} data-fps>{fps}</span>}
            </div>
            <button type="button" className={pill} onClick={() => togglePhoto(true)}>
              {t.world.photo}
            </button>
          </div>

          {/* 아래: 조이스틱, 상호작용, 달리기 */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-4" style={{ paddingBottom: "max(calc(env(safe-area-inset-bottom) + 14px), 18px)" }}>
            <div className="mb-3 flex justify-center">
              {near && (
                <button type="button" onClick={() => ctrlRef.current?.interact()} className="pointer-events-auto fade-up inline-flex min-h-12 items-center gap-2 rounded-full bg-cream px-5 text-sm font-semibold text-night-950 shadow-lg" data-prompt={near.id}>
                  {!touch && <kbd className="rounded bg-night-950/15 px-1.5 text-xs">E</kbd>}
                  {promptLabel(near)}
                </button>
              )}
            </div>
            <div className="flex items-end justify-between">
              {touch ? <div className="pointer-events-auto"><Joystick label={t.world.joystick} onMove={(x, y) => ctrlRef.current?.setMove(x, y)} /></div> : <span className={`${pill} pointer-events-none`}>{t.world.hintKeys}</span>}
              {touch && (
                <button
                  type="button"
                  aria-pressed={run}
                  onClick={() => {
                    setRun(!run);
                    ctrlRef.current?.setRun(!run);
                  }}
                  className={`pointer-events-auto h-16 w-16 rounded-full border border-white/25 text-sm font-semibold backdrop-blur ${run ? "bg-cream text-night-950" : "bg-night-950/50 text-cream"}`}
                >
                  {t.world.run}
                </button>
              )}
            </div>
          </div>
        </>
      )}

      {photo && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 grid gap-3 px-4" style={{ paddingBottom: "max(calc(env(safe-area-inset-bottom) + 14px), 18px)" }}>
          <div className="pointer-events-auto flex flex-wrap justify-center gap-2">
            {POSES.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={pose === p}
                onClick={() => {
                  setPose(p);
                  ctrlRef.current?.setPose(p);
                }}
                className={`rounded-full px-3 py-1.5 text-xs ${pose === p ? "bg-cream text-night-950" : "bg-night-950/65 text-cream"}`}
              >
                {t.world.poses[p]}
              </button>
            ))}
          </div>
          <div className="pointer-events-auto flex justify-center gap-3">
            <button type="button" onClick={() => togglePhoto(false)} className="rounded-full bg-night-950/65 px-4 py-2 text-sm text-cream">
              {t.world.photoExit}
            </button>
            <button type="button" onClick={shoot} disabled={busy} className="rounded-full bg-cream px-6 py-2 text-sm font-semibold text-night-950">
              {busy ? t.v3d.shooting : t.world.shoot}
            </button>
          </div>
        </div>
      )}

      {slow && !photo && (
        <div className="absolute inset-x-0 top-24 z-10 flex justify-center px-6">
          <Link href="/?3d=0" className="rounded-full bg-night-950/85 px-4 py-2 text-xs text-cream">
            {t.world.slow} · {t.world.classic}
          </Link>
        </div>
      )}

      <p aria-live="polite" className="pointer-events-none absolute inset-x-0 top-[38%] z-30 flex justify-center px-6">
        {toast && <span className="fade-up rounded-full bg-night-950/90 px-4 py-2 text-sm text-cream shadow-lg">{toast}</span>}
      </p>

      {/* 장면을 못 만지는 사람을 위한 바로가기 */}
      <div className="sr-only">
        <button type="button" onClick={() => setSheet({ kind: "post" })}>{t.v3d.openPost}</button>
        <button type="button" onClick={() => setSheet({ kind: "tree" })}>{t.v3d.openTree}</button>
        <button type="button" onClick={() => setSheet({ kind: "santa" })}>{t.world.talkSanta}</button>
        {WORLD_SHOPS.map((s) => (
          <button key={s.id} type="button" onClick={() => setSheet({ kind: "shop", id: s.id })}>
            {t.v3d.openShop(s.name[lang])}
          </button>
        ))}
      </div>

      <ShopSheet shop={shop} onClose={close}>
        {shop?.id === "lanterns" && (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn-primary h-12" onClick={lantern}>
              {t.world.lantern}
            </button>
            <Link href="/wish" className="btn-secondary h-12">
              {t.world.wishWrite}
            </Link>
          </div>
        )}
      </ShopSheet>

      <Sheet open={sheet?.kind === "post"} title={t.v3d.postTitle} onClose={close}>
        <div className="grid gap-3">
          <p className="text-sm text-cream/75">{t.v3d.postAsk}</p>
          <Link href="/card/new" className="btn-primary h-13">{t.v3d.writeCard}</Link>
          <div className="grid grid-cols-3 gap-2">
            <Link href="/letter/new" className="btn-secondary h-12 text-sm">{t.v3d.sealed}</Link>
            <Link href="/wish" className="btn-secondary h-12 text-sm">{t.v3d.wishCard}</Link>
            <Link href="/santa" className="btn-secondary h-12 text-sm">{t.v3d.santa}</Link>
          </div>
        </div>
      </Sheet>

      <Sheet open={sheet?.kind === "tree"} title={t.v3d.treeTitle} onClose={close}>
        <div className="grid gap-3">
          <p className="text-sm leading-relaxed text-cream/75">{myTrees[0] ? t.world.treeOrnaments(myTrees[0].ornaments.length) : t.world.treeNone}</p>
          {myTrees.slice(0, 3).map((tr) => (
            <Link key={tr.id} href={treePath(tr)} className="btn-secondary h-12">
              {tr.name}
            </Link>
          ))}
          <Link href="/tree/new" className="btn-red h-13">{t.landing.makeTree}</Link>
        </div>
      </Sheet>

      <Sheet open={sheet?.kind === "santa"} title={t.world.santaTitle} onClose={close}>
        <div className="grid gap-3">
          <p className="text-sm leading-relaxed text-cream/75">{t.world.santaBody}</p>
          <Link href="/santa" className="btn-red h-13">{t.world.santaWrite}</Link>
          <button type="button" className="btn-secondary h-12" onClick={lantern}>
            {t.world.lantern}
          </button>
        </div>
      </Sheet>
    </div>
  );
}
