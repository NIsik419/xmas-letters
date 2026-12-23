import type { Metadata } from "next";
import ErrorScreen from "@/components/ErrorScreen";
import Header from "@/components/Header";
import BadgeView from "@/components/seoul/BadgeView";
import { dict } from "@/i18n/dict";
import { getDict } from "@/i18n/server";
import { decodeBadge } from "@/lib/seoul/badge";
import { ogBase } from "@/lib/site";

type Props = { params: Promise<{ d: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { d } = await params;
  const r = decodeBadge(d);
  if (!r.ok) return { title: (await getDict()).t.seoul.badge.metaTitle, robots: { index: false } };
  const t = dict[r.value.lang];
  const title = t.seoul.badge.ogTitle(r.value.name);
  const description = t.seoul.badge.share(r.value.name, r.value.zones.length);
  return { title, description, robots: { index: false, follow: false }, openGraph: { ...ogBase(r.value.lang), title, description }, twitter: { card: "summary_large_image", title, description } };
}

export default async function BadgePage({ params }: Props) {
  const [{ d }, { t }] = await Promise.all([params, getDict()]);
  const r = decodeBadge(d);
  if (!r.ok) return <ErrorScreen error={r.error} retryHref="/seoul/quest" retryLabel={t.seoul.badge.tryIt} />;
  return (
    <>
      <Header />
      <main id="main" className="flex-1 px-5 pb-14 pt-6">
        <BadgeView badge={r.value} />
      </main>
    </>
  );
}
