import type { Metadata } from "next";
import ErrorScreen from "@/components/ErrorScreen";
import Header from "@/components/Header";
import { dict } from "@/i18n/dict";
import { getDict } from "@/i18n/server";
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
  if (!r.ok) return { title: (await getDict()).t.errors.unreadableLetter, robots: { index: false } };
  // 미리보기에 편지 본문은 넣지 않습니다(봉인 연출 유지).
  const L = r.value.lang;
  const title = dict[L].letter.ogTitle(r.value.to);
  const description = letterShareText(r.value, L);
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { ...ogBase(L), title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function LetterPage({ params, searchParams }: Props) {
  const [{ d }, sp, { t }] = await Promise.all([params, searchParams, getDict()]);
  const r = decodeLetter(d);
  if (!r.ok) return <ErrorScreen error={r.error} retryHref="/letter/new" retryLabel={t.letter.newLetter} />;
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
