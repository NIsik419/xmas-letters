import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export default function Header() {
  return (
    <header className="relative z-10 flex items-center justify-between px-5 pt-4">
      <Link href="/" className="flex items-center gap-2 text-sm font-bold tracking-tight text-glow-soft">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
          <path d="M12 2l1.8 5.5H19l-4.3 3.2 1.6 5.4L12 12.8 7.7 16.1l1.6-5.4L5 7.5h5.2z" fill="#ffcf70" />
          <rect x="4" y="17" width="16" height="5" rx="1.5" fill="#d64545" />
        </svg>
        {SITE_NAME}
      </Link>
    </header>
  );
}
