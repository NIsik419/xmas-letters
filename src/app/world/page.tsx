import type { Metadata } from "next";
import { getDict } from "@/i18n/server";
import WorldGate from "@/components/world/WorldGate";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDict();
  return { title: t.world.metaTitle, description: t.world.metaDesc };
}

export default async function WorldPage() {
  const { t } = await getDict();
  return (
    <main id="main" className="flex-1">
      <h1 className="sr-only">{t.world.metaTitle}</h1>
      <WorldGate />
    </main>
  );
}
