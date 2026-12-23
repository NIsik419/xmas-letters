"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import CharCount from "@/components/CharCount";
import Ornament from "@/components/Ornament";
import ShareActions from "@/components/ShareActions";
import Sheet from "@/components/Sheet";
import TreeArt from "@/components/TreeArt";
import { cleanText, MAX_ENCODED_LENGTH, textLength } from "@/lib/codec";
import { getMyTree, saveMyTree } from "@/lib/myTrees";
import { treeShareText } from "@/lib/shareText";
import { useI18n } from "@/i18n/client";
import {
  encodeTree, freeSlots, mergeTrees, ORNAMENTS, placeOrnament, removeOrnament,
  SLOTS, TREE_LIMITS, treePath, type Ornament as OrnamentT, type OrnamentType, type Tree,
} from "@/lib/tree";

type Mode = "loading" | "owner" | "visitor";

export default function TreeRoom({ initial }: { initial: Tree }) {
  const { t, lang } = useI18n();
  const ornamentName = (type: OrnamentType) => t.tree.ornaments[type];
  const [tree, setTree] = useState<Tree>(initial);
  const [mode, setMode] = useState<Mode>("loading");
  const [pickSlot, setPickSlot] = useState<number | null>(null);
  const [viewSlot, setViewSlot] = useState<number | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [myVisitSlot, setMyVisitSlot] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const [claimStep, setClaimStep] = useState(0);
  const [addedCount, setAddedCount] = useState(0);

  // 선택 상태(시트 입력값)
  const [choice, setChoice] = useState<OrnamentType>("red");
  const [by, setBy] = useState("");
  const [msg, setMsg] = useState("");
  const [formError, setFormError] = useState("");

  const sync = useCallback((next: Tree, owner: boolean) => {
    setTree(next);
    window.history.replaceState(null, "", treePath(next));
    if (owner) saveMyTree(next);
  }, []);

  useEffect(() => {
    const mine = getMyTree(initial.id);
    if (mine) {
      const { tree: merged, added } = mergeTrees(mine, initial);
      // 기기에 저장된 상태를 기준으로 이 링크에 담긴 친구 오너먼트만 더합니다.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMode("owner");
      sync(merged, true);
      if (added > 0) setAddedCount(added);
    } else {
      setMode("visitor");
    }
  }, [initial, sync]);

  useEffect(() => {
    // 합쳐진 개수 알림은 현재 화면 언어로 보여 줍니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (addedCount > 0) setToast(t.tree.added(addedCount));
  }, [addedCount, t]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const isOwner = mode === "owner";
  const free = freeSlots(tree);
  const friendOrnaments = tree.ornaments.filter((o) => o.by);
  const viewing = viewSlot !== null ? tree.ornaments.find((o) => o.slot === viewSlot) : undefined;

  function openPicker(slot?: number) {
    if (mode === "loading") return;
    if (!isOwner && myVisitSlot !== null) {
      setToast(t.tree.onlyOne);
      return;
    }
    const target = slot ?? free[Math.floor(free.length / 2)] ?? null;
    if (target === null || target === undefined) {
      setToast(t.tree.full);
      return;
    }
    setFormError("");
    setPickSlot(target);
  }

  function onPlace(e: React.FormEvent) {
    e.preventDefault();
    if (pickSlot === null) return;
    const name = cleanText(by, TREE_LIMITS.by);
    if (!isOwner && !name) {
      setFormError(t.tree.needVisitorName);
      return;
    }
    if (textLength(by) > TREE_LIMITS.by || textLength(msg) > TREE_LIMITS.message) {
      setFormError(t.common.reduceText);
      return;
    }
    const o: OrnamentT = {
      slot: pickSlot,
      type: choice,
      by: isOwner ? "" : name,
      message: isOwner ? "" : cleanText(msg, TREE_LIMITS.message),
    };
    const next = placeOrnament(tree, o);
    if (encodeTree(next).length > MAX_ENCODED_LENGTH) {
      setFormError(t.tree.overBudget);
      return;
    }
    sync(next, isOwner);
    setPickSlot(null);
    if (!isOwner) {
      setMyVisitSlot(o.slot);
      setMsg("");
      window.setTimeout(() => setShareOpen(true), 500);
    }
  }

  function onRemove(slot: number) {
    sync(removeOrnament(tree, slot), isOwner);
    if (slot === myVisitSlot) setMyVisitSlot(null);
    setViewSlot(null);
  }

  function claim() {
    if (claimStep === 0) {
      setClaimStep(1);
      return;
    }
    saveMyTree(tree);
    setMode("owner");
    setMyVisitSlot(null);
    setToast(t.tree.claimed);
  }

  const canRemove = (o: OrnamentT) => isOwner || o.slot === myVisitSlot;
  const pickable = mode !== "loading" && (isOwner || myVisitSlot === null);

  return (
    <div className="flex flex-1 flex-col">
      <section className="text-center">
        <p className="text-sm text-glow-soft">{isOwner ? t.tree.mine : t.tree.christmasTree}</p>
        <h1 className="mt-1 font-serif text-2xl font-bold">{t.tree.treeOf(tree.name)}</h1>
        <p className="mt-2 text-sm text-cream/70">
          {mode === "loading" && "\u00a0"}
          {isOwner && (friendOrnaments.length ? t.tree.friendsLeft(friendOrnaments.length) : t.tree.ownerHint)}
          {mode === "visitor" &&
            (myVisitSlot === null ? t.tree.visitorHint : t.tree.visitorDone)}
        </p>
      </section>

      <div className="relative mx-auto mt-4 aspect-[300/360] w-full max-w-[360px]">
        <TreeArt />
        {SLOTS.map((s, i) => {
          const o = tree.ornaments.find((x) => x.slot === i);
          const style = { left: `${(s.x / 300) * 100}%`, top: `${(s.y / 360) * 100}%` };
          if (o) {
            return (
              <button
                key={i}
                type="button"
                onClick={() => setViewSlot(i)}
                style={style}
                className={`absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition hover:scale-110 ${
                  o.slot === myVisitSlot ? "ring-2 ring-glow ring-offset-2 ring-offset-transparent" : ""
                }`}
                aria-label={o.by ? t.tree.byLabel(o.by, ornamentName(o.type), o.message) : ornamentName(o.type)}
              >
                <span className="drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)]">
                  <Ornament type={o.type} size={30} />
                </span>
              </button>
            );
          }
          if (!pickable) return null;
          return (
            <button
              key={i}
              type="button"
              onClick={() => openPicker(i)}
              style={style}
              className="absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
              aria-label={t.tree.slotLabel(i + 1)}
            >
              <span className="block h-5 w-5 rounded-full border-2 border-dashed border-white/40 bg-white/5" />
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-3">
        {isOwner && (
          <>
            <button type="button" onClick={() => setShareOpen(true)} className="btn-primary h-14 text-lg">
              {t.tree.sendLink}
            </button>
            <button type="button" onClick={() => openPicker()} className="btn-secondary">
              {t.tree.addOrnament}
            </button>
          </>
        )}
        {mode === "visitor" && myVisitSlot === null && (
          <button type="button" onClick={() => openPicker()} className="btn-red h-14 text-lg">
            {t.tree.visitorCta}
          </button>
        )}
        {mode === "visitor" && myVisitSlot !== null && (
          <button type="button" onClick={() => setShareOpen(true)} className="btn-primary h-14 text-lg">
            {t.tree.sendTo(tree.name)}
          </button>
        )}
      </div>

      <section aria-labelledby="msgs" className="mt-8">
        <h2 id="msgs" className="mb-3 text-base font-bold text-glow-soft">
          {t.tree.messages} {friendOrnaments.length > 0 && <span className="text-cream/60">{friendOrnaments.length}</span>}
        </h2>
        {friendOrnaments.length === 0 ? (
          <p className="rounded-2xl bg-white/5 px-4 py-5 text-center text-sm text-cream/60">
            {t.tree.noMessages}
            {isOwner && <><br />{t.tree.inviteHint}</>}
          </p>
        ) : (
          <ul className="grid gap-2">
            {friendOrnaments.map((o) => (
              <li key={o.slot}>
                <button
                  type="button"
                  onClick={() => setViewSlot(o.slot)}
                  className="flex w-full items-center gap-3 rounded-2xl bg-white/5 px-4 py-3 text-left hover:bg-white/10"
                >
                  <Ornament type={o.type} size={28} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{o.by}</span>
                    <span className="block truncate text-sm text-cream/70">{o.message || t.tree.onlyOrnament}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {mode === "visitor" && (
        <div className="mt-10 grid gap-3 text-center">
          <Link href="/tree/new" className="btn-secondary">
            {t.tree.makeMine}
          </Link>
          <button type="button" onClick={claim} className="text-xs text-cream/45 underline underline-offset-4">
            {claimStep === 0 ? t.tree.claim1 : t.tree.claim2}
          </button>
        </div>
      )}

      <p aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-6">
        {toast && <span className="fade-up rounded-full bg-night-950/90 px-4 py-2 text-sm text-cream shadow-lg">{toast}</span>}
      </p>

      <Sheet open={pickSlot !== null} title={isOwner ? t.tree.pickTitle : t.tree.pickTitleVisitor(tree.name)} onClose={() => setPickSlot(null)}>
        <form onSubmit={onPlace} className="grid gap-4">
          <fieldset>
            <legend className="field-label">{t.tree.ornament}</legend>
            <div className="grid grid-cols-4 gap-2">
              {ORNAMENTS.map((o) => (
                <label
                  key={o.id}
                  className={`flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 py-2 ${
                    choice === o.id ? "border-glow bg-glow/10" : "border-transparent bg-white/5"
                  }`}
                >
                  <input type="radio" name="orn" className="sr-only" checked={choice === o.id} onChange={() => setChoice(o.id)} />
                  <Ornament type={o.id} size={34} />
                  <span className="text-[11px] text-cream/75">{ornamentName(o.id)}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {!isOwner && (
            <>
              <div>
                <div className="flex items-end justify-between">
                  <label htmlFor="by" className="field-label">{t.tree.myName}</label>
                  <CharCount value={by} max={TREE_LIMITS.by} />
                </div>
                <input id="by" className="field" value={by} onChange={(e) => setBy(e.target.value)} placeholder={t.tree.myNamePh} autoComplete="off" />
              </div>
              <div>
                <div className="flex items-end justify-between">
                  <label htmlFor="msg" className="field-label">{t.tree.note}</label>
                  <CharCount value={msg} max={TREE_LIMITS.message} />
                </div>
                <input id="msg" className="field" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={t.tree.notePh} autoComplete="off" />
              </div>
            </>
          )}
          <p className="min-h-4 text-sm text-berry" aria-live="polite">{formError}</p>
          <button type="submit" className="btn-primary">
            {t.tree.place}
          </button>
        </form>
      </Sheet>

      <Sheet open={!!viewing} title={viewing?.by ? t.tree.ornamentOf(viewing.by) : t.tree.ornament} onClose={() => setViewSlot(null)}>
        {viewing && (
          <div className="grid gap-4 text-center">
            <div className="mx-auto">
              <Ornament type={viewing.type} size={72} />
            </div>
            <div className="text-sm text-cream/60">{ornamentName(viewing.type)}</div>
            {viewing.by ? (
              <p className="whitespace-pre-wrap rounded-2xl bg-white/5 px-4 py-4 font-serif text-lg">{viewing.message || t.tree.noMessage}</p>
            ) : (
              <p className="text-sm text-cream/70">{t.tree.ownerOrnament(tree.name)}</p>
            )}
            {canRemove(viewing) && (
              <button type="button" onClick={() => onRemove(viewing.slot)} className="btn-secondary text-berry">
                {t.tree.remove}
              </button>
            )}
          </div>
        )}
      </Sheet>

      <Sheet open={shareOpen} title={isOwner ? t.tree.shareTitleOwner : t.tree.sendTo(tree.name)} onClose={() => setShareOpen(false)}>
        {!isOwner && (
          <p className="mb-4 rounded-2xl bg-glow/10 px-4 py-3 text-sm text-glow-soft">
            {t.tree.visitorShareNote(tree.name)}
          </p>
        )}
        <ShareActions
          path={treePath(tree)}
          text={treeShareText(tree, isOwner ? "owner" : "visitor", lang)}
          title={t.tree.shareTitle(tree.name)}
          showOpen={false}
        />
      </Sheet>
    </div>
  );
}
