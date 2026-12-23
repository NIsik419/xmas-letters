import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import WishComposer from "./WishComposer";

export const metadata: Metadata = {
  title: "소원 카드",
  description: "올해 크리스마스 소원을 카드로 만들어 친구들과 나눠 보세요.",
};

export default function WishPage() {
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-12 pt-6">
        <h1 className="mb-1 font-serif text-2xl font-bold">크리스마스 소원 카드</h1>
        <p className="mb-6 text-sm text-cream/65">
          소원을 적으면 나눌 수 있는 카드가 생겨요. 산타에게 직접 쓰고 싶다면{" "}
          <Link href="/santa" className="text-glow underline underline-offset-4">산타에게 편지 쓰기</Link>
        </p>
        <WishComposer />
      </main>
    </>
  );
}
