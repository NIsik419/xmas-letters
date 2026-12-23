"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useI18n } from "@/i18n/client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <h1 className="text-2xl font-bold">{t.errors.crashTitle}</h1>
      <p className="mt-3 max-w-xs text-[15px] leading-relaxed text-cream/70">
        {t.errors.crashBody}
      </p>
      <div className="mt-8 grid w-full max-w-xs gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          {t.errors.retry}
        </button>
        <Link href="/" className="btn-secondary">
          {t.common.home}
        </Link>
      </div>
    </main>
  );
}
