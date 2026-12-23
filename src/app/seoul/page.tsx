import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import KoinLinks from "@/components/seoul/KoinLinks";
import SeoulBoard from "@/components/seoul/SeoulBoard";
import { getDict } from "@/i18n/server";
import { ogBase } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { t, lang } = await getDict();
  return {
    title: t.seoul.metaTitle,
    description: t.seoul.metaDesc,
    openGraph: { ...ogBase(lang), title: t.seoul.metaTitle, description: t.seoul.metaDesc },
    twitter: { card: "summary_large_image", title: t.seoul.metaTitle, description: t.seoul.metaDesc },
  };
}

const ITEMS = [
  { key: "tree", href: "/tree/new?seoul=1", icon: "🎄", cls: "btn-red" },
  { key: "card", href: "/card/new?seoul=1", icon: "💌", cls: "btn-primary" },
  { key: "quest", href: "/seoul/quest", icon: "🗺️", cls: "btn-secondary" },
  { key: "type", href: "/seoul/type", icon: "✨", cls: "btn-secondary" },
  { key: "lantern", href: "/seoul/lantern", icon: "🏮", cls: "btn-secondary" },
] as const;

export default async function SeoulPage() {
  const { t } = await getDict();
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-14 pt-6">
        <section className="text-center">
          <p className="text-[11px] font-semibold tracking-[0.25em] text-glow">{t.seoul.kicker}</p>
          <h1 className="mt-2 font-serif text-3xl font-bold leading-tight">{t.seoul.heading}</h1>
          <p className="mt-2 text-sm text-cream/70">{t.seoul.sub}</p>
        </section>

        <ul className="mt-7 grid gap-3">
          {ITEMS.map((it) => {
            const [title, desc] = t.seoul.hub[it.key];
            return (
              <li key={it.key}>
                <Link href={it.href} className="panel flex items-center gap-4 p-4 transition hover:bg-white/10" data-hub={it.key}>
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-2xl" aria-hidden>
                    {it.icon}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-cream">{title}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-cream/60">{desc}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-6">
          <SeoulBoard />
        </div>

        <div className="mt-6">
          <KoinLinks />
        </div>
      </main>
    </>
  );
}
