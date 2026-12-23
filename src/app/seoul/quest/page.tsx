import type { Metadata } from "next";
import Header from "@/components/Header";
import Quest from "@/components/seoul/Quest";
import { getDict } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.seoul.quest.title, description: t.seoul.quest.sub };
}

export default async function QuestPage() {
  const { t } = await getDict();
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-14 pt-6">
        <p className="text-[11px] font-semibold tracking-[0.25em] text-glow">{t.seoul.kicker}</p>
        <h1 className="mt-1 font-serif text-2xl font-bold">{t.seoul.quest.title}</h1>
        <p className="mb-6 mt-1 text-sm text-cream/65">{t.seoul.quest.sub}</p>
        <Quest />
      </main>
    </>
  );
}
