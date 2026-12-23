import type { Metadata } from "next";
import ErrorScreen from "@/components/ErrorScreen";
import Header from "@/components/Header";
import { DECODE_ERROR_MESSAGES } from "@/lib/codec";
import { treeShareText } from "@/lib/shareText";
import { ogBase } from "@/lib/site";
import { decodeTree } from "@/lib/tree";
import TreeRoom from "./TreeRoom";

type Props = { params: Promise<{ d: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { d } = await params;
  const r = decodeTree(d);
  if (!r.ok) return { title: "열 수 없는 트리", robots: { index: false } };
  const friends = r.value.ornaments.filter((o) => o.by).length;
  const title = `${r.value.name}님의 크리스마스 트리`;
  const description = friends
    ? `친구 ${friends}명이 오너먼트를 달았어요. 당신도 하나 달아 주세요!`
    : treeShareText(r.value, "owner");
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { ...ogBase(), title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function TreePage({ params }: Props) {
  const { d } = await params;
  const r = decodeTree(d);
  if (!r.ok) {
    const m = DECODE_ERROR_MESSAGES[r.error];
    return <ErrorScreen title={m.title} body={m.body} retryHref="/tree/new" retryLabel="트리 새로 만들기" />;
  }
  return (
    <>
      <Header />
      <main id="main" className="flex flex-1 flex-col px-5 pb-16 pt-4">
        <TreeRoom key={r.value.id} initial={r.value} />
      </main>
    </>
  );
}
