import type { Metadata } from "next";
import Link from "next/link";
import BellMusic from "@/components/BellMusic";
import Header from "@/components/Header";
import Village from "./Village";

export const metadata: Metadata = {
  title: "크리스마스 마을 구경",
  description: "불 켜진 가게들을 둘러보며 크리스마스 분위기를 느껴 보세요.",
};

export default function VillagePage() {
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-12 pt-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h1 className="font-serif text-2xl font-bold">크리스마스 마을</h1>
            <p className="mt-1 text-sm text-cream/65">가게를 눌러 구경해 보세요.</p>
          </div>
          <BellMusic />
        </div>
        <Village />
        <div className="mt-8 grid grid-cols-2 gap-3">
          <Link href="/card/new" className="btn-primary">카드 만들기</Link>
          <Link href="/tree/new" className="btn-red">내 트리 꾸미기</Link>
        </div>
      </main>
    </>
  );
}
