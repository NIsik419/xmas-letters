/** 기존 메뉴형 랜딩. 3D를 쓸 수 없거나 ?3d=0일 때 보여 줍니다. */
import Link from "next/link";
import Header from "@/components/Header";
import HeroArt from "@/components/HeroArt";
import Lights from "@/components/Lights";
import ChristmasCountdown from "@/components/ChristmasCountdown";
import { getDict } from "@/i18n/server";
import SeasonLine from "@/components/SeasonLine";
import { getSeasonInfo } from "@/lib/seasonServer";

export default async function ClassicLanding() {
  const { t } = await getDict();
  const { season } = await getSeasonInfo();
  const title = t.landing.titleB(t.site.name);
  const yearEnd = season !== "christmas";
  return (
    <>
      <Lights />
      <Header />
      <main id="main" className="flex flex-1 flex-col px-5 pb-10">
        <section className="fade-up pt-4 text-center">
          <p className="mx-auto inline-block rounded-full border border-glow/30 bg-glow/10 px-3 py-1 text-xs font-medium text-glow-soft">
            {yearEnd ? t.season[season].badge : t.landing.badge}
          </p>
          {yearEnd ? (
            <h1 className="mt-4 font-serif text-[2.1rem] font-bold leading-tight tracking-tight text-cream" data-season-title>
              {t.season[season].kicker}
              <br />
              <span className="text-glow">{t.site.name}</span>
            </h1>
          ) : (
            <h1 className="mt-4 font-serif text-[2.1rem] font-bold leading-tight tracking-tight text-cream">
              {t.landing.titleA}
              <br />
              {title.pre}
              <span className="text-glow">{title.name}</span>
              {title.post}
            </h1>
          )}
          <p className="mx-auto mt-3 max-w-[20rem] text-[15px] leading-relaxed text-cream/75">{yearEnd ? t.season[season].tagline : t.landing.intro}</p>
          <SeasonLine />
        </section>

        <div className="mt-6 px-2">
          <HeroArt label={t.landing.heroAlt} />
        </div>

        <nav aria-label={t.landing.makeCard} className="mt-6 grid gap-3">
          <Link href="/card/new" className="btn-primary h-14 text-lg">
            {t.landing.makeCard}
          </Link>
          <Link href="/tree/new" className="btn-red h-14 text-lg">
            {t.landing.makeTree}
          </Link>
        </nav>

        {!yearEnd && (
          <section aria-labelledby="countdown-title" className="panel mt-8 text-center">
            <h2 id="countdown-title" className="mb-3 text-sm font-medium text-cream/70">
              {t.landing.countdown}
            </h2>
            <ChristmasCountdown />
          </section>
        )}

        <section aria-labelledby="how-title" className="mt-8">
          <h2 id="how-title" className="mb-3 text-base font-bold text-glow-soft">
            {t.landing.howTitle}
          </h2>
          <ol className="grid gap-2 text-[15px] text-cream/85">
            {t.landing.how.map((line, i) => (
              <li key={line} className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-glow/20 text-sm font-bold text-glow">
                  {i + 1}
                </span>
                {line}
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="more-title" className="mt-8">
          <h2 id="more-title" className="mb-3 text-base font-bold text-glow-soft">
            {t.landing.moreTitle}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {t.landing.extras.map((e) => (
              <Link key={e.href} href={e.href} className="panel block p-4 transition hover:bg-white/10">
                <div className="font-semibold text-cream">{e.title}</div>
                <div className="mt-1 text-xs leading-snug text-cream/60">{e.desc}</div>
              </Link>
            ))}
          </div>
        </section>

        <footer className="mt-10 text-center text-xs leading-relaxed text-cream/45">
          {t.landing.footer1}
          <br />
          {t.landing.footer2}
        </footer>
      </main>
    </>
  );
}
