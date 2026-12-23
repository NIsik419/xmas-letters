import type { Metadata } from "next";
import ErrorScreen from "@/components/ErrorScreen";
import Header from "@/components/Header";
import { DECODE_ERROR_MESSAGES } from "@/lib/codec";
import { decodeLetter, previewOverride } from "@/lib/letter";
import { letterShareText } from "@/lib/shareText";
import { ogBase } from "@/lib/site";
import LetterView from "./LetterView";

type Props = {
  params: Promise<{ d: string }>;
  searchParams: Promise<{ preview?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { d } = await params;
  const r = decodeLetter(d);
  if (!r.ok) return { title: "열 수 없는 편지", robots: { index: false } };
  // 미리보기에 편지 본문은 넣지 않습니다(봉인 연출 유지).
  const title = `${r.value.to}님에게 봉인 편지가 도착했어요`;
  const description = letterShareText(r.value);
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { ...ogBase(), title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function LetterPage({ params, searchParams }: Props) {
  const [{ d }, sp] = await Promise.all([params, searchParams]);
  const r = decodeLetter(d);
  if (!r.ok) {
    const m = DECODE_ERROR_MESSAGES[r.error];
    return <ErrorScreen title={m.title} body={m.body} retryHref="/letter/new" retryLabel="편지 새로 쓰기" />;
  }
  return (
    <>
      <Header />
      <main id="main" className="flex flex-1 flex-col px-5 pb-12 pt-6">
        <LetterView
          envelope={{ to: r.value.to, from: r.value.from, year: r.value.year }}
          encoded={d}
          forced={previewOverride(sp.preview)}
        />
      </main>
    </>
  );
}
