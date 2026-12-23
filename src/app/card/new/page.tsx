import type { Metadata } from "next";
import Header from "@/components/Header";
import { CARD_LIMITS } from "@/lib/card";
import { cleanText } from "@/lib/codec";
import CardComposer from "./CardComposer";

export const metadata: Metadata = {
  title: "크리스마스 카드 만들기",
  description: "디자인을 고르고 메시지를 쓰면 바로 보낼 수 있는 링크가 생겨요.",
};

type Props = { searchParams: Promise<{ to?: string | string[]; from?: string | string[] }> };

export default async function NewCardPage({ searchParams }: Props) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => cleanText(Array.isArray(v) ? v[0] : v, CARD_LIMITS.to);
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-12 pt-6">
        <h1 className="mb-1 font-serif text-2xl font-bold">크리스마스 카드 쓰기</h1>
        <p className="mb-6 text-sm text-cream/65">가입 없이, 링크 하나로 보내요.</p>
        <CardComposer initialTo={one(sp.to)} initialFrom={one(sp.from)} />
      </main>
    </>
  );
}
