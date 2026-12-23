import type { Metadata } from "next";
import Header from "@/components/Header";
import TypeTest from "@/components/seoul/TypeTest";
import { getDict } from "@/i18n/server";
import { ogBase } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { t, lang } = await getDict();
  return { title: t.seoul.type.metaTitle, description: t.seoul.type.sub, openGraph: { ...ogBase(lang), title: t.seoul.type.title, description: t.seoul.type.sub } };
}

export default async function TypePage() {
  const { t } = await getDict();
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-14 pt-6">
        <p className="text-[11px] font-semibold tracking-[0.25em] text-glow">{t.seoul.kicker}</p>
        <h1 className="mt-1 font-serif text-2xl font-bold">{t.seoul.type.title}</h1>
        <p className="mb-6 mt-1 text-sm text-cream/65">{t.seoul.type.sub}</p>
        <TypeTest />
      </main>
    </>
  );
}
