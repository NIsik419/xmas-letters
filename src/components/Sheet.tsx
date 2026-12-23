"use client";

import { useEffect, useRef } from "react";
import { useI18n } from "@/i18n/client";

type Props = { open: boolean; title: string; onClose: () => void; children: React.ReactNode };

/** 모바일 하단 시트. Esc로 닫기, 열릴 때 첫 입력으로 포커스. */
export default function Sheet({ open, title, onClose, children }: Props) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const first = el?.querySelector<HTMLElement>("input, textarea, button:not([data-close])");
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button type="button" aria-label={t.common.close} data-close className="absolute inset-0 bg-black/55" onClick={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="fade-up relative max-h-[88dvh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl border-t border-white/10 bg-night-800 px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-4 shadow-2xl"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/20" aria-hidden />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" data-close onClick={onClose} className="rounded-full px-3 py-1 text-sm text-cream/70 hover:bg-white/10">
            {t.common.close}
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
