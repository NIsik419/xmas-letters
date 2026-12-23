import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import { getDict } from "@/i18n/server";
import WishComposer from "./WishComposer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.wish.metaTitle, description: t.wish.metaDesc };
}

export default async function WishPage() {
  const { t } = await getDict();
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-12 pt-6">
        <h1 className="mb-1 font-serif text-2xl font-bold">{t.wish.heading}</h1>
        <p className="mb-6 text-sm text-cream/65">
          {t.wish.subA}{" "}
          <Link href="/santa" className="text-glow underline underline-offset-4">{t.wish.subLink}</Link>
        </p>
        <WishComposer />
      </main>
    </>
  );
}
