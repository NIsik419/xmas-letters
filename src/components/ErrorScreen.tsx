import Link from "next/link";
import Header from "./Header";

type Props = {
  title: string;
  body: string;
  retryHref?: string;
  retryLabel?: string;
};

export default function ErrorScreen({ title, body, retryHref, retryLabel }: Props) {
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
        <h1 className="mt-6 text-2xl font-bold text-cream">{title}</h1>
        <p className="mt-3 max-w-xs text-[15px] leading-relaxed text-cream/70">{body}</p>
        <div className="mt-8 grid w-full max-w-xs gap-3">
          {retryHref && (
            <Link href={retryHref} className="btn-primary">
              {retryLabel ?? "새로 만들기"}
            </Link>
          )}
          <Link href="/" className="btn-secondary">
            처음으로
          </Link>
        </div>
      </main>
    </>
  );
}
