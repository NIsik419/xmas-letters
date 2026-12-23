import type { Metadata } from "next";
import Header from "@/components/Header";
import { getDict } from "@/i18n/server";
import LetterComposer from "./LetterComposer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.letter.metaTitle, description: t.letter.metaDesc };
}

export default async function NewLetterPage() {
  const { t } = await getDict();
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-12 pt-6">
        <h1 className="mb-1 font-serif text-2xl font-bold">{t.letter.heading}</h1>
        <p className="mb-6 text-sm text-cream/65">{t.letter.sub}</p>
        <LetterComposer />
      </main>
    </>
  );
}
