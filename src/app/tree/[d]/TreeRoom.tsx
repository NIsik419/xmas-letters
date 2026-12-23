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
import {
  encodeTree, freeSlots, mergeTrees, ORNAMENTS, ornamentName, placeOrnament, removeOrnament,
  SLOTS, TREE_LIMITS, treePath, type Ornament as OrnamentT, type OrnamentType, type Tree,
} from "@/lib/tree";

type Mode = "loading" | "owner" | "visitor";

export default function TreeRoom({ initial }: { initial: Tree }) {
  const [tree, setTree] = useState<Tree>(initial);
  const [mode, setMode] = useState<Mode>("loading");
  const [pickSlot, setPickSlot] = useState<number | null>(null);
  const [viewSlot, setViewSlot] = useState<number | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [myVisitSlot, setMyVisitSlot] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const [claimStep, setClaimStep] = useState(0);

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
      if (added > 0) setToast(`친구가 단 오너먼트 ${added}개가 새로 달렸어요`);
    } else {
      setMode("visitor");
    }
  }, [initial, sync]);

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
      setToast("오너먼트는 하나만 달 수 있어요. 단 것을 눌러 떼고 다시 고를 수 있어요.");
      return;
    }
    const target = slot ?? free[Math.floor(free.length / 2)] ?? null;
    if (target === null || target === undefined) {
      setToast("트리가 꽉 찼어요. 더 달 자리가 없어요.");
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
      setFormError("이름을 적어 주세요. 트리 주인이 누가 달았는지 알 수 있어요.");
      return;
    }
    if (textLength(by) > TREE_LIMITS.by || textLength(msg) > TREE_LIMITS.message) {
      setFormError("글자 수를 줄여 주세요.");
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
      setFormError("링크에 담을 수 있는 양을 넘었어요. 메시지를 조금 줄여 주세요.");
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
    setToast("이 기기에서 내 트리로 관리할게요");
  }

  const canRemove = (o: OrnamentT) => isOwner || o.slot === myVisitSlot;
  const pickable = mode !== "loading" && (isOwner || myVisitSlot === null);

  return (
    <div className="flex flex-1 flex-col">
      <section className="text-center">
        <p className="text-sm text-glow-soft">{isOwner ? "내 트리" : "크리스마스 트리"}</p>
        <h1 className="mt-1 font-serif text-2xl font-bold">{tree.name}님의 트리</h1>
        <p className="mt-2 text-sm text-cream/70">
          {mode === "loading" && "\u00a0"}
          {isOwner && (friendOrnaments.length ? `친구 ${friendOrnaments.length}명이 흔적을 남겼어요` : "빈 자리를 눌러 오너먼트를 달아 보세요")}
          {mode === "visitor" &&
            (myVisitSlot === null ? "빈 자리를 눌러 오너먼트와 한마디를 남겨 주세요" : "오너먼트를 달았어요. 이제 링크를 보내 주세요")}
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
                aria-label={o.by ? `${o.by}님이 단 ${ornamentName(o.type)}${o.message ? ": " + o.message : ""}` : `${ornamentName(o.type)}`}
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
              aria-label={`${i + 1}번 빈 자리에 오너먼트 달기`}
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
              친구에게 트리 링크 보내기
            </button>
            <button type="button" onClick={() => openPicker()} className="btn-secondary">
              오너먼트 달기
            </button>
          </>
        )}
        {mode === "visitor" && myVisitSlot === null && (
          <button type="button" onClick={() => openPicker()} className="btn-red h-14 text-lg">
            오너먼트 달고 한마디 남기기
          </button>
        )}
        {mode === "visitor" && myVisitSlot !== null && (
          <button type="button" onClick={() => setShareOpen(true)} className="btn-primary h-14 text-lg">
            {tree.name}님에게 링크 보내기
          </button>
        )}
      </div>

      <section aria-labelledby="msgs" className="mt-8">
        <h2 id="msgs" className="mb-3 text-base font-bold text-glow-soft">
          남긴 메시지 {friendOrnaments.length > 0 && <span className="text-cream/60">{friendOrnaments.length}</span>}
        </h2>
        {friendOrnaments.length === 0 ? (
          <p className="rounded-2xl bg-white/5 px-4 py-5 text-center text-sm text-cream/60">
            아직 남겨진 메시지가 없어요.
            {isOwner && <><br />트리 링크를 보내 친구들을 초대해 보세요.</>}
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
                    <span className="block truncate text-sm text-cream/70">{o.message || "(오너먼트만 남겼어요)"}</span>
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
            나도 내 트리 만들기
          </Link>
          <button type="button" onClick={claim} className="text-xs text-cream/45 underline underline-offset-4">
            {claimStep === 0 ? "제 트리인데 다른 기기에서 열었어요" : "한 번 더 누르면 이 기기에서 내 트리로 관리해요"}
          </button>
        </div>
      )}

      <p aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-6">
        {toast && <span className="fade-up rounded-full bg-night-950/90 px-4 py-2 text-sm text-cream shadow-lg">{toast}</span>}
      </p>

      <Sheet open={pickSlot !== null} title={isOwner ? "오너먼트 고르기" : `${tree.name}님 트리에 오너먼트 달기`} onClose={() => setPickSlot(null)}>
        <form onSubmit={onPlace} className="grid gap-4">
          <fieldset>
            <legend className="field-label">오너먼트</legend>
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
                  <span className="text-[11px] text-cream/75">{o.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {!isOwner && (
            <>
              <div>
                <div className="flex items-end justify-between">
                  <label htmlFor="by" className="field-label">내 이름</label>
                  <CharCount value={by} max={TREE_LIMITS.by} />
                </div>
                <input id="by" className="field" value={by} onChange={(e) => setBy(e.target.value)} placeholder="예: 민수" autoComplete="off" />
              </div>
              <div>
                <div className="flex items-end justify-between">
                  <label htmlFor="msg" className="field-label">한마디 (선택)</label>
                  <CharCount value={msg} max={TREE_LIMITS.message} />
                </div>
                <input id="msg" className="field" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="메리 크리스마스!" autoComplete="off" />
              </div>
            </>
          )}
          <p className="min-h-4 text-sm text-berry" aria-live="polite">{formError}</p>
          <button type="submit" className="btn-primary">
            트리에 달기
          </button>
        </form>
      </Sheet>

      <Sheet open={!!viewing} title={viewing?.by ? `${viewing.by}님의 오너먼트` : "오너먼트"} onClose={() => setViewSlot(null)}>
        {viewing && (
          <div className="grid gap-4 text-center">
            <div className="mx-auto">
              <Ornament type={viewing.type} size={72} />
            </div>
            <div className="text-sm text-cream/60">{ornamentName(viewing.type)}</div>
            {viewing.by ? (
              <p className="whitespace-pre-wrap rounded-2xl bg-white/5 px-4 py-4 font-serif text-lg">{viewing.message || "(메시지 없이 오너먼트만 남겼어요)"}</p>
            ) : (
              <p className="text-sm text-cream/70">{tree.name}님이 직접 단 오너먼트예요.</p>
            )}
            {canRemove(viewing) && (
              <button type="button" onClick={() => onRemove(viewing.slot)} className="btn-secondary text-berry">
                이 오너먼트 떼기
              </button>
            )}
          </div>
        )}
      </Sheet>

      <Sheet open={shareOpen} title={isOwner ? "트리 링크 보내기" : `${tree.name}님에게 보내기`} onClose={() => setShareOpen(false)}>
        {!isOwner && (
          <p className="mb-4 rounded-2xl bg-glow/10 px-4 py-3 text-sm text-glow-soft">
            서버에 저장되지 않아서, 이 링크를 {tree.name}님에게 보내야 내 오너먼트가 트리에 보여요.
          </p>
        )}
        <ShareActions
          path={treePath(tree)}
          text={treeShareText(tree, isOwner ? "owner" : "visitor")}
          title={`${tree.name}님의 크리스마스 트리`}
          showOpen={false}
        />
      </Sheet>
    </div>
  );
}
