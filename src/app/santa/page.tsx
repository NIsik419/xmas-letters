import type { Metadata } from "next";
import Header from "@/components/Header";
import { getDict } from "@/i18n/server";
import SantaLetter from "./SantaLetter";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.santa.metaTitle, description: t.santa.metaDesc };
}

export default async function SantaPage() {
  const { t } = await getDict();
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-12 pt-6">
        <h1 className="mb-1 font-serif text-2xl font-bold">{t.santa.heading}</h1>
        <p className="mb-6 text-sm text-cream/65">{t.santa.sub}</p>
        <SantaLetter />
      </main>
    </>
  );
}
