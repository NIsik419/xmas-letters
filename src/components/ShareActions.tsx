"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { canWebShare, copyText } from "@/lib/clipboard";

type Props = {
  /** 사이트 기준 경로(/card/...) 또는 절대 URL */
  path: string;
  text: string;
  title?: string;
  /** 새 창에서 열기 버튼 표시 */
  showOpen?: boolean;
  primaryLabel?: string;
};

function absolute(path: string) {
  if (/^https?:\/\//.test(path)) return path;
  return `${window.location.origin}${path}`;
}

export default function ShareActions({ path, text, title, showOpen = true, primaryLabel }: Props) {
  const { t } = useI18n();
  const [url, setUrl] = useState("");
  const [shareable, setShareable] = useState(false);
  const [status, setStatus] = useState<"" | "copied" | "copied-text" | "failed">("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const u = absolute(path);
    // 브라우저에서만 알 수 있는 값(origin, Web Share 지원 여부)을 마운트 후 반영합니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrl(u);
    setShareable(canWebShare({ title, text, url: u }));
  }, [path, text, title]);

  useEffect(() => {
    if (!status) return;
    const id = window.setTimeout(() => setStatus(""), 2500);
    return () => window.clearTimeout(id);
  }, [status]);

  async function onShare() {
    try {
      await navigator.share({ title, text, url });
    } catch (e) {
      // 사용자가 취소한 경우는 조용히 넘어갑니다.
      if ((e as DOMException)?.name !== "AbortError") await onCopy(true);
    }
  }

  async function onCopy(withText = false) {
    const ok = await copyText(withText ? `${text}\n${url}` : url);
    if (ok) {
      setStatus(withText ? "copied-text" : "copied");
    } else {
      setStatus("failed");
      inputRef.current?.select();
    }
  }

  return (
    <div className="grid gap-3">
      <label className="sr-only" htmlFor="share-url">
        {t.share.url}
      </label>
      <input
        id="share-url"
        ref={inputRef}
        readOnly
        value={url}
        onFocus={(e) => e.currentTarget.select()}
        className="field truncate font-mono text-xs text-cream/70"
      />
      <div className="grid grid-cols-2 gap-3">
        {shareable ? (
          <button type="button" onClick={onShare} className="btn-primary">
            {primaryLabel ?? t.share.share}
          </button>
        ) : (
          <button type="button" onClick={() => onCopy(true)} className="btn-primary">
            {t.share.copyWithText}
          </button>
        )}
        <button type="button" onClick={() => onCopy(false)} className="btn-secondary">
          {t.share.copyLink}
        </button>
      </div>
      {showOpen && url && (
        <a href={url} target="_blank" rel="noopener" className="btn-secondary">
          {t.share.openNew}
        </a>
      )}
      <div className="rounded-2xl bg-white/5 px-4 py-3 text-sm text-cream/80">
        <div className="mb-1 text-xs font-medium text-glow-soft">{t.share.textLabel}</div>
        {text}
      </div>
      <p aria-live="polite" className="min-h-5 text-center text-sm text-glow-soft">
        {status === "copied" && t.share.copied}
        {status === "copied-text" && t.share.copiedText}
        {status === "failed" && t.share.failed}
      </p>
    </div>
  );
}
