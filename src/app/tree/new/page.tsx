import type { Metadata } from "next";
import Header from "@/components/Header";
import { getDict } from "@/i18n/server";
import TreeCreator from "./TreeCreator";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.tree.metaTitle, description: t.tree.metaDesc };
}

export default async function NewTreePage() {
  const { t } = await getDict();
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-12 pt-6">
        <h1 className="mb-1 font-serif text-2xl font-bold">{t.tree.heading}</h1>
        <p className="mb-6 text-sm text-cream/65">{t.tree.sub}</p>
        <TreeCreator />
      </main>
    </>
  );
}
