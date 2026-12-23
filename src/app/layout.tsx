import type { Metadata, Viewport } from "next";
import "./globals.css";
import Snow from "@/components/Snow";
import Sky from "@/components/Sky";
import { SITE_NAME, SITE_TAGLINE, siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${SITE_NAME} · ${SITE_TAGLINE}`, template: `%s · ${SITE_NAME}` },
  description: "가입 없이 링크 하나로 크리스마스 카드를 보내고, 친구들과 트리를 함께 꾸며 보세요.",
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "ko_KR",
    title: `${SITE_NAME} · ${SITE_TAGLINE}`,
    description: "가입 없이 링크 하나로 크리스마스 카드를 보내고, 친구들과 트리를 함께 꾸며 보세요.",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b1229",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body className="antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-glow focus:px-3 focus:py-2 focus:text-night-950"
        >
          본문으로 건너뛰기
        </a>
        <Sky />
        <Snow />
        <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[480px] flex-col pb-[env(safe-area-inset-bottom)]">
          {children}
        </div>
      </body>
    </html>
  );
}
