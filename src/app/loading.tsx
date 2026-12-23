"use client";

import { useI18n } from "@/i18n/client";

export default function Loading() {
  const { t } = useI18n();
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24" role="status" aria-live="polite">
      <svg width="56" height="56" viewBox="0 0 24 24" className="animate-spin [animation-duration:2.4s]" aria-hidden>
        <g stroke="#ffcf70" strokeWidth="1.8" strokeLinecap="round" fill="none">
          <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
          <path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" />
        </g>
      </svg>
      <p className="text-sm text-cream/70">{t.common.loading}</p>
    </div>
  );
}
