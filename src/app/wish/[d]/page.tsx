import type { Metadata } from "next";
import Link from "next/link";
import ErrorScreen from "@/components/ErrorScreen";
import Header from "@/components/Header";
import WishCard from "@/components/WishCard";
import { dict } from "@/i18n/dict";
import { getDict } from "@/i18n/server";
import { wishShareText } from "@/lib/shareText";
import { ogBase } from "@/lib/site";
import { decodeWish } from "@/lib/wish";

type Props = { params: Promise<{ d: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { d } = await params;
  const r = decodeWish(d);
  if (!r.ok) return { title: (await getDict()).t.errors.unreadableWish, robots: { index: false } };
  const L = r.value.lang;
  const lantern = r.value.style === 3;
  const title = lantern ? dict[L].seoul.lantern.cardTitle(r.value.name) : dict[L].wish.ogTitle(r.value.name);
  const description = lantern ? dict[L].seoul.lantern.share(r.value.name) : wishShareText(r.value, L);
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { ...ogBase(L), title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function WishViewPage({ params }: Props) {
  const [{ d }, { t }] = await Promise.all([params, getDict()]);
  const r = decodeWish(d);
  if (!r.ok) return <ErrorScreen error={r.error} retryHref="/wish" retryLabel={t.wish.create} />;
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-12 pt-8">
        <div className="fade-up">
          <WishCard wish={r.value} />
        </div>
        <p className="mt-6 text-center text-sm text-cream/70">{t.wish.pray(r.value.name)}</p>
        <div className="mt-6 grid gap-3">
          <Link href="/wish" className="btn-primary">{t.wish.mine}</Link>
          <Link href="/card/new" className="btn-secondary">{t.wish.sendCard}</Link>
        </div>
      </main>
    </>
  );
}
