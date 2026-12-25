import type { Metadata, Viewport } from "next";
import "./globals.css";
import Snow from "@/components/Snow";
import Sky from "@/components/Sky";
import { LangProvider } from "@/i18n/client";
import { SeasonProvider } from "@/components/SeasonProvider";
import { getSeasonInfo } from "@/lib/seasonServer";
import { getDict } from "@/i18n/server";
import { siteUrl } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { lang, t } = await getDict();
  const title = `${t.site.name} · ${t.site.tagline}`;
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: title, template: `%s · ${t.site.name}` },
    description: t.site.description,
    applicationName: t.site.name,
    openGraph: {
      type: "website",
      siteName: t.site.name,
      locale: lang === "en" ? "en_US" : "ko_KR",
      title,
      description: t.site.description,
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b1229",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { lang, t } = await getDict();
  const { season, offset } = await getSeasonInfo();
  return (
    <html lang={lang}>
      <body className="antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-glow focus:px-3 focus:py-2 focus:text-night-950"
        >
          {t.site.skip}
        </a>
        <Sky />
        <Snow />
        <LangProvider lang={lang}>
          <SeasonProvider season={season} offset={offset}>
          <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[480px] flex-col pb-[env(safe-area-inset-bottom)]">
            {children}
          </div>
          </SeasonProvider>
        </LangProvider>
      </body>
    </html>
  );
}
