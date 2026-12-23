import type { Metadata } from "next";
import ErrorScreen from "@/components/ErrorScreen";
import Header from "@/components/Header";
import { decodeCard } from "@/lib/card";
import { DECODE_ERROR_MESSAGES } from "@/lib/codec";
import { cardShareText } from "@/lib/shareText";
import { ogBase } from "@/lib/site";
import CardOpen from "./CardOpen";

type Props = { params: Promise<{ d: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { d } = await params;
  const r = decodeCard(d);
  if (!r.ok) return { title: "열 수 없는 카드", robots: { index: false } };
  const title = `${r.value.to}님에게 크리스마스 카드가 도착했어요`;
  const description = cardShareText(r.value);
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { ...ogBase(), title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function CardPage({ params }: Props) {
  const { d } = await params;
  const r = decodeCard(d);
  if (!r.ok) {
    const m = DECODE_ERROR_MESSAGES[r.error];
    return <ErrorScreen title={m.title} body={m.body} retryHref="/card/new" retryLabel="카드 새로 만들기" />;
  }
  return (
    <>
      <Header />
      <main id="main" className="flex flex-1 flex-col px-5 pb-12 pt-4">
        <CardOpen card={r.value} />
      </main>
    </>
  );
}
