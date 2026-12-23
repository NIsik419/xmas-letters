/** 기존 메뉴형 랜딩. 3D를 쓸 수 없거나 ?3d=0일 때 보여 줍니다. */
import Link from "next/link";
import Header from "@/components/Header";
import HeroArt from "@/components/HeroArt";
import Lights from "@/components/Lights";
import ChristmasCountdown from "@/components/ChristmasCountdown";
import { SITE_NAME } from "@/lib/site";

const EXTRAS = [
  { href: "/letter/new", title: "봉인 편지", desc: "크리스마스 아침에 열리는 편지" },
  { href: "/wish", title: "소원 카드", desc: "올해 소원을 카드로" },
  { href: "/santa", title: "산타에게 편지", desc: "북극으로 날려 보내기" },
  { href: "/village", title: "마을 구경", desc: "불 켜진 가게 둘러보기" },
];

export default function ClassicLanding() {
  return (
    <>
      <Lights />
      <Header />
      <main id="main" className="flex flex-1 flex-col px-5 pb-10">
        <section className="fade-up pt-4 text-center">
          <p className="mx-auto inline-block rounded-full border border-glow/30 bg-glow/10 px-3 py-1 text-xs font-medium text-glow-soft">
            가입 없이 · 링크 하나로
          </p>
          <h1 className="mt-4 font-serif text-[2.1rem] font-bold leading-tight tracking-tight text-cream">
            올해 크리스마스는
            <br />
            <span className="text-glow">{SITE_NAME}</span>에서
          </h1>
          <p className="mx-auto mt-3 max-w-[20rem] text-[15px] leading-relaxed text-cream/75">
            마음을 담은 카드를 쓰고, 친구들이 오너먼트를 달아 주는 트리를 만들어 보세요. 모든 내용은 링크 안에만 담겨요.
          </p>
        </section>

        <div className="mt-6 px-2">
          <HeroArt />
        </div>

        <nav aria-label="시작하기" className="mt-6 grid gap-3">
          <Link href="/card/new" className="btn-primary h-14 text-lg">
            카드 만들기
          </Link>
          <Link href="/tree/new" className="btn-red h-14 text-lg">
            내 트리 꾸미기
          </Link>
        </nav>

        <section aria-labelledby="countdown-title" className="panel mt-8 text-center">
          <h2 id="countdown-title" className="mb-3 text-sm font-medium text-cream/70">
            크리스마스까지 (한국 시간)
          </h2>
          <ChristmasCountdown />
        </section>

        <section aria-labelledby="how-title" className="mt-8">
          <h2 id="how-title" className="mb-3 text-base font-bold text-glow-soft">
            이렇게 써요
          </h2>
          <ol className="grid gap-2 text-[15px] text-cream/85">
            {["카드를 쓰거나 내 트리를 만들어요", "생긴 링크를 카톡이나 인스타로 보내요", "받은 사람은 링크를 열기만 하면 돼요"].map(
              (t, i) => (
                <li key={t} className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-glow/20 text-sm font-bold text-glow">
                    {i + 1}
                  </span>
                  {t}
                </li>
              ),
            )}
          </ol>
        </section>

        <section aria-labelledby="more-title" className="mt-8">
          <h2 id="more-title" className="mb-3 text-base font-bold text-glow-soft">
            더 놀거리
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {EXTRAS.map((e) => (
              <Link key={e.href} href={e.href} className="panel block p-4 transition hover:bg-white/10">
                <div className="font-semibold text-cream">{e.title}</div>
                <div className="mt-1 text-xs leading-snug text-cream/60">{e.desc}</div>
              </Link>
            ))}
          </div>
        </section>

        <footer className="mt-10 text-center text-xs leading-relaxed text-cream/45">
          내용은 서버에 저장되지 않고 링크 안에만 담겨요.
          <br />
          링크를 가진 사람은 누구나 내용을 볼 수 있으니 민감한 정보는 적지 마세요.
        </footer>
      </main>
    </>
  );
}
