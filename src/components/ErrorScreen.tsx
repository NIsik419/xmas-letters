"use client";

import Link from "next/link";
import Header from "./Header";
import { useI18n } from "@/i18n/client";
import type { DecodeError } from "@/lib/codec";

type Props = {
  /** 직접 문구를 주거나, 링크 해석 오류 종류를 주면 사전에서 문구를 고릅니다. */
  title?: string;
  body?: string;
  error?: DecodeError;
  retryHref?: string;
  retryLabel?: string;
};

export default function ErrorScreen({ title, body, error, retryHref, retryLabel }: Props) {
  const { t } = useI18n();
  const m = error ? t.errors[error] : null;
  return (
    <>
      <Header />
      <main id="main" className="flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
        <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden className="float-y">
          <rect x="14" y="28" width="68" height="46" rx="6" fill="#fff6e5" />
          <path d="M14 34 L48 56 L82 34" stroke="#d64545" strokeWidth="4" fill="none" />
          <circle cx="70" cy="26" r="14" fill="#1d2a55" stroke="#ffcf70" strokeWidth="3" />
          <path d="M70 18v10M70 32v2" stroke="#ffcf70" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <h1 className="mt-6 text-2xl font-bold text-cream">{m?.title ?? title}</h1>
        <p className="mt-3 max-w-xs text-[15px] leading-relaxed text-cream/70">{m?.body ?? body}</p>
        <div className="mt-8 grid w-full max-w-xs gap-3">
          {retryHref && (
            <Link href={retryHref} className="btn-primary">
              {retryLabel}
            </Link>
          )}
          <Link href="/" className="btn-secondary">
            {t.common.home}
          </Link>
        </div>
      </main>
    </>
  );
}
