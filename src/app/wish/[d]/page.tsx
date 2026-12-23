import type { Metadata } from "next";
import Link from "next/link";
import ErrorScreen from "@/components/ErrorScreen";
import Header from "@/components/Header";
import WishCard from "@/components/WishCard";
import { DECODE_ERROR_MESSAGES } from "@/lib/codec";
import { wishShareText } from "@/lib/shareText";
import { ogBase } from "@/lib/site";
import { decodeWish } from "@/lib/wish";

type Props = { params: Promise<{ d: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { d } = await params;
  const r = decodeWish(d);
  if (!r.ok) return { title: "열 수 없는 소원 카드", robots: { index: false } };
  const title = `${r.value.name}님의 크리스마스 소원`;
  const description = wishShareText(r.value);
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { ...ogBase(), title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function WishViewPage({ params }: Props) {
  const { d } = await params;
  const r = decodeWish(d);
  if (!r.ok) {
    const m = DECODE_ERROR_MESSAGES[r.error];
    return <ErrorScreen title={m.title} body={m.body} retryHref="/wish" retryLabel="소원 카드 만들기" />;
  }
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-12 pt-8">
        <div className="fade-up">
          <WishCard wish={r.value} />
        </div>
        <p className="mt-6 text-center text-sm text-cream/70">{r.value.name}님의 소원이 이뤄지길 함께 빌어 주세요.</p>
        <div className="mt-6 grid gap-3">
          <Link href="/wish" className="btn-primary">나도 소원 카드 만들기</Link>
          <Link href="/card/new" className="btn-secondary">크리스마스 카드 보내기</Link>
        </div>
      </main>
    </>
  );
}
