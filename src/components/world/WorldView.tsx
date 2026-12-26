"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import Sheet from "../Sheet";
import ShopSheet from "../ShopSheet";
import CelebrationModal from "./CelebrationModal";
import CollectionHud from "./CollectionHud";
import DoorTransition, { type DoorPhase } from "./DoorTransition";
import FirstVisitGuide from "./FirstVisitGuide";
import InteractPrompt from "./InteractPrompt";
import Joystick from "./Joystick";
import PhotoOverlay from "./PhotoOverlay";
import WorldChat from "./WorldChat";
import WorldPresence from "./WorldPresence";
import WorldWishes from "./WorldWishes";
import { useSeason } from "../SeasonProvider";
import type { WishLantern } from "@/lib/lantern";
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
const GUIDE_KEY = "noonkkot:world:guide:v1";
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
function hasSeenGuide(): boolean {
  try {
    return window.localStorage.getItem(GUIDE_KEY) === "1";
  } catch {
    return false;
  }
}
function markGuideSeen() {
  try {
    window.localStorage.setItem(GUIDE_KEY, "1");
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
type PhotoPreview = { blob: Blob; url: string };
const FLAKES_TOTAL = 24;

export default function WorldView({ onFail, incoming }: { onFail: () => void; incoming?: WishLantern | null }) {
  const { t, lang } = useI18n();
  const { nowMs } = useSeason();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fadeRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<WorldController | null>(null);
  const savedRef = useRef<Saved>({ stamps: [], flakes: [] });
  const previewRef = useRef<PhotoPreview | null>(null);
  const [ready, setReady] = useState(false);
  const [loadPct, setLoadPct] = useState(28);
  const [showLoad, setShowLoad] = useState(true);
  const [door, setDoor] = useState<{ phase: DoorPhase; target: Area }>({ phase: "idle", target: "out" });
  const [near, setNear] = useState<Interactable | null>(null);
  const [area, setArea] = useState<Area>("out");
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [celebration, setCelebration] = useState<"stamps" | "flakes" | null>(null);
  const [toast, setToast] = useState("");
  const [stamps, setStamps] = useState(0);
  const [flakes, setFlakes] = useState(0);
  const [photo, setPhoto] = useState(false);
  const [pose, setPose] = useState<Pose>("none");
  const [busy, setBusy] = useState(false);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [preview, setPreview] = useState<PhotoPreview | null>(null);
  const [touch, setTouch] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [run, setRun] = useState(false);
  const [slow, setSlow] = useState(false);
  const [fps, setFps] = useState("");
  const [myTrees, setMyTrees] = useState<Tree[]>([]);
  const failRef = useRef(onFail);
  useEffect(() => {
    failRef.current = onFail;
  }, [onFail]);

  const dismissGuide = useCallback(() => {
    markGuideSeen();
    setGuideOpen(false);
  }, []);

  const clearPreview = useCallback(() => {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current.url);
      previewRef.current = null;
    }
    setPreview(null);
  }, []);

  useEffect(() => () => clearPreview(), [clearPreview]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const coarse = window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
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
    let celebrateTimer = 0;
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
        now: nowMs(),
        fadeEl: fadeRef.current,
        onProgress: (pct) => setLoadPct(pct),
        onIntroDone: () => {
          if (!hasSeenGuide()) setGuideOpen(true);
        },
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
          if (n >= total) {
            celebrateTimer = window.setTimeout(() => setCelebration("flakes"), 900);
          }
        },
        onCelebrate: () => {
          celebrateTimer = window.setTimeout(() => {
            setCelebration("stamps");
            setToast(t.world.celebrate);
          }, 1100);
        },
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
    const onFirstTouch = () => setTouch(true);
    canvas.addEventListener("webglcontextlost", onLost);
    window.addEventListener("touchstart", onFirstTouch, { once: true, passive: true });
    return () => {
      window.clearTimeout(hideTimer);
      window.clearTimeout(celebrateTimer);
      canvas.removeEventListener("webglcontextlost", onLost);
      window.removeEventListener("touchstart", onFirstTouch);
      ctrl.dispose();
      ctrlRef.current = null;
      if (window.__noonkkotWorld === ctrl) delete window.__noonkkotWorld;
    };
    // 언어가 바뀌면 간판·말풍선을 다시 그리도록 새로 만듭니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  useEffect(() => {
    if (!guideOpen) return;
    const timer = window.setTimeout(dismissGuide, 8500);
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "e", "escape"].includes(k)) {
        dismissGuide();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [guideOpen, dismissGuide]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    ctrlRef.current?.setInputEnabled(sheet === null && !photo && celebration === null);
    if (sheet?.kind === "tree") {
      // 트리 패널을 열 때 이 기기에 저장된 내 트리를 다시 읽어 3D 트리에도 반영합니다.
      const trees = listMyTrees();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMyTrees(trees);
      ctrlRef.current?.setOrnaments(ornamentsOf(trees));
    }
  }, [sheet, photo, celebration]);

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
    if (on) {
      dismissGuide();
      setCelebration(null);
    } else {
      clearPreview();
    }
    ctrlRef.current?.setPhotoMode(on);
    ctrlRef.current?.setInputEnabled(!on);
  }

  async function shoot() {
    const ctrl = ctrlRef.current;
    if (!ctrl || busy) return;
    setBusy(true);
    setShutterFlash(true);
    window.setTimeout(() => setShutterFlash(false), 280);
    try {
      const blob = await ctrl.capture();
      clearPreview();
      const url = URL.createObjectURL(blob);
      const next = { blob, url };
      previewRef.current = next;
      setPreview(next);
    } catch {
      setToast(t.v3d.failed);
    } finally {
      setBusy(false);
    }
  }

  async function savePreview() {
    const current = previewRef.current;
    if (!current) return;
    try {
      const file = new File([current.blob], "noonkkot-world.png", { type: "image/png" });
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
      const a = document.createElement("a");
      a.href = current.url;
      a.download = "noonkkot-world.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setToast(t.v3d.saved);
    } catch {
      setToast(t.v3d.failed);
    }
  }

  const shop = sheet?.kind === "shop" ? WORLD_SHOPS.find((s) => s.id === sheet.id) ?? null : null;
  const pill = "pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-glow-soft/22 bg-night-950/78 px-3 py-1.5 text-xs font-medium text-cream/90 transition-colors hover:bg-night-900/90";

  return (
    <div className="fixed inset-0 z-20 overflow-hidden bg-night-900" data-world="3d" data-area={area}>
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full touch-none select-none" aria-label={t.world.canvasLabel} role="img" />
      <div ref={fadeRef} className="pointer-events-none absolute inset-0 z-40 bg-night-950 opacity-0" aria-hidden />
      <DoorTransition phase={door.phase} target={door.target} />
      {showLoad && <WorldLoading progress={loadPct} fading={ready} />}

      {!photo && (
        <>
          {/* 위: 처음으로, 모은 것, 안내·사진 모드 */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 px-3" style={{ paddingTop: "max(calc(env(safe-area-inset-top) + 10px), 12px)" }}>
            <div className="flex flex-col items-start gap-2">
              <Link href="/" className={pill}>
                ← {t.world.home}
              </Link>
              <CollectionHud
                stamps={stamps}
                stampsTotal={STAMPS.length}
                flakes={flakes}
                flakesTotal={FLAKES_TOTAL}
                onOpenCelebration={(kind) => setCelebration(kind)}
              />
              {fps && <span className={pill} data-fps>{fps}</span>}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className="pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-full border border-glow-soft/22 bg-night-950/78 text-xs font-bold text-glow-soft transition-colors hover:bg-night-900/90"
                aria-label={t.world.guideButton}
                aria-expanded={guideOpen}
                onClick={() => setGuideOpen((v) => !v)}
                data-guide-toggle
              >
                ?
              </button>
              <button type="button" className={pill} onClick={() => togglePhoto(true)} data-photo-enter>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
                  <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                  <circle cx="12" cy="13" r="3.2" />
                </svg>
                {t.world.photo}
              </button>
            </div>
          </div>

          <FirstVisitGuide open={guideOpen && ready && sheet === null && celebration === null} touch={touch} onDismiss={dismissGuide} />

          {/* 아래: 상호작용 버튼, 조이스틱, 달리기 */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-5" style={{ paddingBottom: "max(calc(env(safe-area-inset-bottom) + 18px), 22px)" }}>
            <div className="mb-3.5 flex min-h-12 justify-center">
              <InteractPrompt
                near={near}
                area={area}
                touch={touch}
                label={near ? promptLabel(near) : ""}
                onInteract={() => {
                  dismissGuide();
                  ctrlRef.current?.interact();
                }}
              />
            </div>
            {touch && (
              <div className="flex items-end justify-between">
                <div className="pointer-events-auto">
                  <Joystick
                    label={t.world.joystick}
                    onMove={(x, y) => {
                      if (guideOpen && (Math.abs(x) > 0.15 || Math.abs(y) > 0.15)) dismissGuide();
                      ctrlRef.current?.setMove(x, y);
                    }}
                  />
                </div>
                <button
                  type="button"
                  aria-pressed={run}
                  onClick={() => {
                    const next = !run;
                    setRun(next);
                    ctrlRef.current?.setRun(next);
                  }}
                  data-run-btn
                  className={`pointer-events-auto mb-2 flex h-[68px] w-[68px] flex-col items-center justify-center gap-0.5 rounded-full border text-[11px] font-bold transition-transform active:scale-95 ${
                    run
                      ? "border-cream/85 bg-gradient-to-b from-[#ffe296] to-[#f2b644] text-night-950 opacity-100"
                      : "border-glow-soft/30 bg-night-950/72 text-cream/90 opacity-85"
                  }`}
                  style={
                    run
                      ? { boxShadow: "inset 0 1px 0 rgba(255,255,255,0.7), 0 4px 14px -4px rgba(255, 207, 112, 0.55)" }
                      : { boxShadow: "inset 0 1px 0 rgba(255,246,229,0.12)" }
                  }
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <circle cx="14.5" cy="4.5" r="2" fill="currentColor" stroke="none" />
                    <path d="M6 12h3.5l2.5-3 3 2.5 3.5-.5" />
                    <path d="M12 11.5l-2 5 4 1.5-1.5 3" />
                    <path d="M9.5 16.5l-3.5 2.5" />
                    {run && <path d="M3 8h3M2 15h3" opacity="0.8" />}
                  </svg>
                  <span>{t.world.run}</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* 연말 모드 소원등(받은 소원등, 띄우기, 트리 옆 카운트다운) */}
      <WorldWishes ctrl={ctrlRef} ready={ready} incoming={incoming} hidden={photo} onToast={setToast} />

      {/* 광장 채팅: 채팅 서버 주소가 없으면 그리지 않음. 사진 모드에서는 숨기되 연결은 유지 */}
      <WorldPresence ctrl={ctrlRef} ready={ready} hidden={photo} />
      <WorldChat hidden={photo} />

      {photo && (
        <PhotoOverlay
          pose={pose}
          busy={busy}
          flashing={shutterFlash}
          previewUrl={preview?.url ?? null}
          onSelectPose={(p) => {
            setPose(p);
            ctrlRef.current?.setPose(p);
          }}
          onShoot={shoot}
          onSavePreview={savePreview}
          onRetake={clearPreview}
          onExit={() => togglePhoto(false)}
        />
      )}

      <CelebrationModal
        kind={celebration}
        stampsTotal={STAMPS.length}
        onClose={() => setCelebration(null)}
        onPhoto={() => togglePhoto(true)}
      />

      {slow && !photo && (
        <div className="absolute inset-x-0 top-28 z-10 flex justify-center px-6">
          <Link href="/?3d=0" className="rounded-full border border-glow-soft/25 bg-night-950/88 px-4 py-2 text-xs text-cream">
            {t.world.slow} · {t.world.classic}
          </Link>
        </div>
      )}

      <p aria-live="polite" className="pointer-events-none absolute inset-x-0 top-[36%] z-40 flex justify-center px-6">
        {toast && <span className="fade-up rounded-full border border-glow-soft/30 bg-night-950/90 px-4 py-2 text-sm text-cream">{toast}</span>}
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
