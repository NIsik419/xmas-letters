import type { Metadata } from "next";
import Link from "next/link";
import BellMusic from "@/components/BellMusic";
import Header from "@/components/Header";
import { getDict } from "@/i18n/server";
import Village from "./Village";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.village.metaTitle, description: t.village.metaDesc };
}

export default async function VillagePage() {
  const { t } = await getDict();
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-12 pt-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h1 className="font-serif text-2xl font-bold">{t.village.heading}</h1>
            <p className="mt-1 text-sm text-cream/65">{t.village.sub}</p>
          </div>
          <BellMusic />
        </div>
        <Village />
        <Link href="/world" className="btn-secondary mt-6 h-12 w-full">
          {t.world.enter}
        </Link>
        <div className="mt-8 grid grid-cols-2 gap-3">
          <Link href="/card/new" className="btn-primary">{t.landing.makeCard}</Link>
          <Link href="/tree/new" className="btn-red">{t.landing.makeTree}</Link>
        </div>
      </main>
    </>
  );
}
