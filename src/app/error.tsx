"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <h1 className="text-2xl font-bold">잠깐 문제가 생겼어요</h1>
      <p className="mt-3 max-w-xs text-[15px] leading-relaxed text-cream/70">
        화면을 그리다가 오류가 났어요. 다시 시도해도 안 되면 처음 화면에서 시작해 주세요.
      </p>
      <div className="mt-8 grid w-full max-w-xs gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          다시 시도
        </button>
        <Link href="/" className="btn-secondary">
          처음으로
        </Link>
      </div>
    </main>
  );
}
