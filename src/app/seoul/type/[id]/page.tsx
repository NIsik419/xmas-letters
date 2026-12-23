import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import TypeResult from "@/components/seoul/TypeResult";
import { dict } from "@/i18n/dict";
import { getDict } from "@/i18n/server";
import { isTypeId, TYPES } from "@/lib/seoul/typeTest";
import { ogBase } from "@/lib/site";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ l?: string }> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ id }, sp, { lang: ui }] = await Promise.all([params, searchParams, getDict()]);
  if (!isTypeId(id)) return {};
  // 공유한 사람의 언어(?l=en)로 미리보기 문구를 맞춥니다
  const lang = sp.l === "en" ? "en" : sp.l === "ko" ? "ko" : ui;
  const ty = TYPES[id];
  const title = dict[lang].seoul.type.share(ty.name[lang]);
  return { title, description: ty.desc[lang], openGraph: { ...ogBase(lang), title, description: ty.desc[lang] }, twitter: { card: "summary_large_image", title, description: ty.desc[lang] } };
}

export default async function TypeResultPage({ params }: Props) {
  const { id } = await params;
  if (!isTypeId(id)) notFound();
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-14 pt-6">
        <TypeResult id={id} />
      </main>
    </>
  );
}
