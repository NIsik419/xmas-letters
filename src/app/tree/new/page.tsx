import type { Metadata } from "next";
import Header from "@/components/Header";
import TreeCreator from "./TreeCreator";

export const metadata: Metadata = {
  title: "내 트리 만들기",
  description: "이름만 적으면 내 크리스마스 트리가 생겨요. 친구들이 링크로 들어와 오너먼트를 달아 줘요.",
};

export default function NewTreePage() {
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-12 pt-6">
        <h1 className="mb-1 font-serif text-2xl font-bold">내 트리 꾸미기</h1>
        <p className="mb-6 text-sm text-cream/65">이름만 적으면 바로 시작해요. 가입은 필요 없어요.</p>
        <TreeCreator />
      </main>
    </>
  );
}
