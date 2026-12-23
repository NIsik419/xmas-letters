import type { Metadata } from "next";
import ErrorScreen from "@/components/ErrorScreen";
import Header from "@/components/Header";
import { dict } from "@/i18n/dict";
import { getDict } from "@/i18n/server";
import { decodeCard } from "@/lib/card";
import { cardShareText } from "@/lib/shareText";
import { ogBase } from "@/lib/site";
import CardOpen from "./CardOpen";

type Props = { params: Promise<{ d: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { d } = await params;
  const r = decodeCard(d);
  if (!r.ok) return { title: (await getDict()).t.errors.unreadableCard, robots: { index: false } };
  // 미리보기 문구는 카드를 만든 사람의 언어로(크롤러의 언어와 무관하게 같은 문구)
  const L = r.value.lang;
  const t = dict[L];
  const title = t.card.ogTitle(r.value.to);
  const description = cardShareText(r.value, L);
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { ...ogBase(L), title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function CardPage({ params }: Props) {
  const [{ d }, { t }] = await Promise.all([params, getDict()]);
  const r = decodeCard(d);
  if (!r.ok) return <ErrorScreen error={r.error} retryHref="/card/new" retryLabel={t.card.newCard} />;
  return (
    <>
      <Header />
      <main id="main" className="flex flex-1 flex-col px-5 pb-12 pt-4">
        <CardOpen card={r.value} />
      </main>
    </>
  );
}
