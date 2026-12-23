import type { Metadata } from "next";
import Header from "@/components/Header";
import { getDict } from "@/i18n/server";
import { CARD_LIMITS } from "@/lib/card";
import { cleanText } from "@/lib/codec";
import CardComposer from "./CardComposer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.card.metaTitle, description: t.card.metaDesc };
}

type Props = { searchParams: Promise<{ to?: string | string[]; from?: string | string[]; seoul?: string | string[] }> };

export default async function NewCardPage({ searchParams }: Props) {
  const [sp, { t }] = await Promise.all([searchParams, getDict()]);
  const one = (v: string | string[] | undefined) => cleanText(Array.isArray(v) ? v[0] : v, CARD_LIMITS.to);
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-12 pt-6">
        <h1 className="mb-1 font-serif text-2xl font-bold">{t.card.heading}</h1>
        <p className="mb-6 text-sm text-cream/65">{t.card.sub}</p>
        <CardComposer initialTo={one(sp.to)} initialFrom={one(sp.from)} seoul={sp.seoul === "1"} />
      </main>
    </>
  );
}
