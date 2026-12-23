"use client";

import { useEffect, useState } from "react";
import type { Area } from "@/lib/world/engine";
import { BUILDINGS, type Interactable } from "@/lib/world/layout";

type Props = {
  near: Interactable | null;
  area: Area;
  touch: boolean;
  label: string;
  onInteract: () => void;
};

function PromptIcon({ it, area }: { it: Interactable; area: Area }) {
  const hasRoom = BUILDINGS.some((b) => b.id === it.id && b.interior);
  if (it.kind === "exit") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M13 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7" />
        <path d="M16 16l4-4-4-4M20 12H10" />
      </svg>
    );
  }
  if (it.kind === "post" && area !== "out") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 7l9 6 9-6" />
      </svg>
    );
  }
  if ((it.kind === "post" || (it.kind === "shop" && hasRoom)) && area === "out") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M5 20V8a7 7 0 0 1 14 0v12" />
        <path d="M3 20h18" />
        <circle cx="15" cy="13" r="1.2" fill="currentColor" />
      </svg>
    );
  }
  if (it.kind === "tree") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 3l4.5 6.5h-2.5L18 15h-3l3 4H6l3-4H6l4-5.5H7.5z" />
        <path d="M12 19v3" />
      </svg>
    );
  }
  if (it.kind === "santa") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 16c1.5-5.5 5-9.5 10-9.5 2.5 0 4.5 1.5 5.5 3.5" />
        <circle cx="19.5" cy="11.5" r="2" />
        <rect x="3" y="16" width="16" height="3.5" rx="1.75" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 10h16l-1.5-5h-13z" />
      <path d="M5 10v9h14v-9" />
      <path d="M10 19v-5h4v5" />
    </svg>
  );
}

/**
 * 상호작용 버튼. 대상 종류별 아이콘과 부드러운 등장·퇴장 움직임을 갖춥니다.
 * 사라지는 중에는 data-prompt를 즉시 비워 테스트·클릭 오작동을 막습니다.
 */
export default function InteractPrompt({ near, area, touch, label, onInteract }: Props) {
  const [shown, setShown] = useState<{ it: Interactable; label: string } | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (near) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShown({ it: near, label });
      setLeaving(false);
      return;
    }
    if (!shown) return;
    setLeaving(true);
    const id = window.setTimeout(() => {
      setShown(null);
      setLeaving(false);
    }, 160);
    return () => window.clearTimeout(id);
  }, [near, label, shown]);

  if (!shown) return null;
  const active = !leaving && near !== null;

  return (
    <button
      type="button"
      onClick={active ? onInteract : undefined}
      disabled={!active}
      data-prompt={active ? shown.it.id : undefined}
      className={`${active ? "pointer-events-auto world-prompt-in" : "pointer-events-none world-prompt-out"} inline-flex min-h-12 items-center gap-2.5 rounded-full border border-glow bg-gradient-to-b from-[#fff9ec] to-[#ffe6b2] pl-3 pr-5 text-sm font-bold text-night-950 transition-transform active:scale-[0.97]`}
      style={{ boxShadow: "0 6px 18px -6px rgba(7, 11, 29, 0.72), inset 0 1px 0 rgba(255,255,255,0.8)" }}
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-night-950/10 text-night-950">
        <PromptIcon it={shown.it} area={area} />
      </span>
      <span>{shown.label}</span>
      {!touch && (
        <kbd className="ml-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-night-950/25 bg-night-950/10 px-1.5 font-sans text-[11px] font-bold text-night-950 shadow-[0_1px_0_rgba(7,11,29,0.25)]">
          E
        </kbd>
      )}
    </button>
  );
}
