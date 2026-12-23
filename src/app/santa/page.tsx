import type { Metadata } from "next";
import Header from "@/components/Header";
import SantaLetter from "./SantaLetter";

export const metadata: Metadata = {
  title: "산타에게 편지 쓰기",
  description: "산타 할아버지께 편지를 써서 북극으로 날려 보내요.",
};

export default function SantaPage() {
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-12 pt-6">
        <h1 className="mb-1 font-serif text-2xl font-bold">산타에게 편지 쓰기</h1>
        <p className="mb-6 text-sm text-cream/65">편지를 쓰고 보내면 북극 우체국 도장이 찍혀요.</p>
        <SantaLetter />
      </main>
    </>
  );
}
