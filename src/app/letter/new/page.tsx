import type { Metadata } from "next";
import Header from "@/components/Header";
import LetterComposer from "./LetterComposer";

export const metadata: Metadata = {
  title: "봉인 편지 쓰기",
  description: "크리스마스 아침(한국 시간 12월 25일 0시)에 열리는 편지를 보내 보세요.",
};

export default function NewLetterPage() {
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-12 pt-6">
        <h1 className="mb-1 font-serif text-2xl font-bold">봉인 편지 쓰기</h1>
        <p className="mb-6 text-sm text-cream/65">받는 사람은 크리스마스가 되어야 열어 볼 수 있어요.</p>
        <LetterComposer />
      </main>
    </>
  );
}
