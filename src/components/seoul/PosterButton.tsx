"use client";

import { useState } from "react";
import { drawPoster, shareOrDownload, type PosterInput } from "@/lib/seoul/poster";
import { useI18n } from "@/i18n/client";

/** 9:16 스토리 포스터를 만들어 공유하거나 저장 */
export default function PosterButton({ make, filename, className = "btn-secondary" }: { make: () => PosterInput; filename: string; className?: string }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function go() {
    if (busy) return;
    setBusy(true);
    setMsg("");
    try {
      const blob = await drawPoster(make());
      const r = await shareOrDownload(blob, filename, t.seoul.heading);
      if (r === "shared") setMsg(t.seoul.posterShared);
      if (r === "saved") setMsg(t.seoul.posterSaved);
    } catch {
      setMsg(t.seoul.posterFailed);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid gap-1">
      <button type="button" onClick={go} disabled={busy} className={className} data-poster>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden className="mr-1">
          <rect x="6" y="2.5" width="12" height="19" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M9 15l2-2 2 2 2-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {busy ? t.seoul.posterBusy : t.seoul.poster}
      </button>
      <p aria-live="polite" className="min-h-4 text-center text-xs text-cream/60">{msg}</p>
    </div>
  );
}
