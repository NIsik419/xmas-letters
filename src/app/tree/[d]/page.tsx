import type { Metadata } from "next";
import ErrorScreen from "@/components/ErrorScreen";
import Header from "@/components/Header";
import { dict } from "@/i18n/dict";
import { getDict } from "@/i18n/server";
import { treeShareText } from "@/lib/shareText";
import { ogBase } from "@/lib/site";
import { decodeTree } from "@/lib/tree";
import TreeRoom from "./TreeRoom";

type Props = { params: Promise<{ d: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { d } = await params;
  const r = decodeTree(d);
  if (!r.ok) return { title: (await getDict()).t.errors.unreadableTree, robots: { index: false } };
  const L = r.value.lang;
  const t = dict[L];
  const friends = r.value.ornaments.filter((o) => o.by).length;
  const title = t.tree.ogTitle(r.value.name);
  const description = friends ? t.tree.ogFriends(friends) : treeShareText(r.value, "owner", L);
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { ...ogBase(L), title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function TreePage({ params }: Props) {
  const [{ d }, { t }] = await Promise.all([params, getDict()]);
  const r = decodeTree(d);
  if (!r.ok) return <ErrorScreen error={r.error} retryHref="/tree/new" retryLabel={t.tree.newTree} />;
  return (
    <>
      <Header />
      <main id="main" className="flex flex-1 flex-col px-5 pb-16 pt-4">
        <TreeRoom key={r.value.id} initial={r.value} />
      </main>
    </>
  );
}
