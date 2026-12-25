import type { Metadata } from "next";
import Link from "next/link";
import ErrorScreen from "@/components/ErrorScreen";
import WorldGate from "@/components/world/WorldGate";
import { dict } from "@/i18n/dict";
import { getDict } from "@/i18n/server";
import { decodeLantern } from "@/lib/lantern";
import { countryName } from "@/lib/seoul/countries";
import { ogBase } from "@/lib/site";

type Props = { params: Promise<{ d: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { d } = await params;
  const r = decodeLantern(d);
  if (!r.ok) return { title: (await getDict()).t.lantern.metaTitle, robots: { index: false } };
  const t = dict[r.value.lang];
  const title = t.lantern.incoming(r.value.name);
  const description = t.lantern.shareText(r.value.name);
  return { title, description, robots: { index: false, follow: false }, openGraph: { ...ogBase(r.value.lang), title, description }, twitter: { card: "summary_large_image", title, description } };
}

/** 받은 소원등: 3D 마을을 열고 그 소원등을 먼저 띄움. 3D가 안 되면 소원만 보여 줌 */
export default async function LanternPage({ params }: Props) {
  const [{ d }, { t, lang }] = await Promise.all([params, getDict()]);
  const r = decodeLantern(d);
  if (!r.ok) return <ErrorScreen error={r.error} retryHref="/world?wish=1" retryLabel={t.lantern.myTurn} />;
  const l = r.value;
  const fallback = (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center" data-world="fallback" data-lantern-fallback>
      <p className="text-xs text-cream/60">{t.lantern.noWebgl}</p>
      <div className="w-full max-w-xs rounded-2xl border border-[#ffb45c]/40 bg-night-950/80 px-5 py-5">
        <p className="text-xs font-semibold text-[#ffd59a]">
          {t.lantern.incoming(l.name)}
          {l.country !== "XX" && <span className="ml-1 font-normal text-cream/60">· {t.lantern.incomingFrom(countryName(l.country, lang))}</span>}
        </p>
        <p className="mt-2 text-lg leading-snug text-cream">“{l.wish}”</p>
      </div>
      <Link href="/seoul/lantern" className="btn-primary h-12 w-full max-w-xs">
        {t.lantern.myTurn}
      </Link>
    </div>
  );
  return (
    <main id="main" className="flex-1">
      <h1 className="sr-only">{t.lantern.incoming(l.name)}</h1>
      <WorldGate incoming={l} fallback={fallback} />
    </main>
  );
}
