"use client";

import { useEffect, useRef, useState, type FormEvent, type MutableRefObject } from "react";
import Sheet from "../Sheet";
import CountrySelect from "../seoul/CountrySelect";
import { useLiveSeason, useMinuteClock } from "../SeasonProvider";
import { useI18n } from "@/i18n/client";
import { copyText } from "@/lib/clipboard";
import { charLength } from "@/lib/chat/rules";
import { LANTERN_LIMITS, checkLantern, lanternColor, lanternPath, loadMyLanterns, saveMyLantern, type LanternError, type WishLantern } from "@/lib/lantern";
import { countdownToNewYear, kstParts, seasonAt } from "@/lib/season";
import { countryName, getMyCountry, setMyCountry } from "@/lib/seoul/countries";
import { drawWishPoster } from "@/lib/seoul/poster";
import type { WorldController } from "@/lib/world/engine";

type Card = { kind: "incoming" | "mine"; lantern: WishLantern };

const HUD_TOP = "max(calc(env(safe-area-inset-top) + 128px), 130px)";
const CARD_BOTTOM = "max(calc(env(safe-area-inset-bottom) + 172px), 176px)";

/**
 * 연말 모드 소원등: 띄우기 시트, 받은 소원등, 트리 옆 카운트다운 팻말, 이 기기에 남긴 소원등.
 * 서버가 없으니 하늘에는 이 기기에서 띄운 소원등과 링크로 받은 소원등만 보입니다.
 */
export default function WorldWishes({
  ctrl,
  ready,
  incoming,
  hidden,
  onToast,
}: {
  ctrl: MutableRefObject<WorldController | null>;
  ready: boolean;
  incoming?: WishLantern | null;
  hidden: boolean;
  onToast: (msg: string) => void;
}) {
  const { t, lang } = useI18n();
  const season = useLiveSeason();
  const now = useMinuteClock();
  const [open, setOpen] = useState(false);
  const [wish, setWish] = useState("");
  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [err, setErr] = useState<LanternError | null>(null);
  const [mine, setMine] = useState<WishLantern[]>([]);
  const [card, setCard] = useState<Card | null>(null);
  const [posting, setPosting] = useState(false);
  const started = useRef(false);

  // 이 기기에 남긴 소원등과 고른 나라 불러오기
  useEffect(() => {
    const list = loadMyLanterns();
    // 저장소는 브라우저에서만 읽을 수 있어 마운트 뒤에 채움
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMine(list);
    setCountry(getMyCountry() ?? "");
  }, []);

  // 마을이 준비되면: 남긴 소원등을 하늘에, 받은 소원등을 먼저 띄우기, ?wish=1이면 시트 열기
  useEffect(() => {
    if (!ready) return;
    const c = ctrl.current;
    if (!c) return;
    c.setSavedWishes(loadMyLanterns().map((l) => lanternColor(l.country)));
    if (incoming && !started.current) {
      // 처음 카메라가 마을로 내려오는 연출이 끝난 뒤 띄움(느린 기기에서는 더 걸림, 최대 12초)
      const t0 = Date.now();
      const timer = window.setInterval(() => {
        const st = c.state();
        if (!st.introDone && Date.now() - t0 < 12_000) return;
        window.clearInterval(timer);
        started.current = true;
        c.launchWish({ label: incoming.name ? `${incoming.name}: ${incoming.wish}` : incoming.wish, color: lanternColor(incoming.country) });
        c.lookUp(6);
        setCard({ kind: "incoming", lantern: incoming });
      }, 250);
      return () => window.clearInterval(timer);
    }
    // 주소의 ?wish=1은 브라우저에서만 읽을 수 있어 마을이 준비된 뒤에 시트를 엶
    if (!incoming && !started.current && new URLSearchParams(window.location.search).get("wish") === "1") {
      started.current = true;
      setOpen(true);
    }
  }, [ready, incoming, ctrl]);

  // 트리 옆 팻말: 12/26~31은 새해까지 남은 시간(1분마다), 1월은 새해 인사
  useEffect(() => {
    const c = ctrl.current;
    if (!c || !ready || now === null) return;
    const s = seasonAt(now);
    if (s === "yearend") {
      const cd = countdownToNewYear(now);
      c.setSign(cd ? t.season.countdown(cd) : null);
    } else if (s === "newyear") c.setSign(t.season.newYearSign(kstParts(now).y));
    else c.setSign(null);
  }, [now, ready, ctrl, t]);

  const launch = (e: FormEvent) => {
    e.preventDefault();
    const bad = checkLantern({ wish, country, name });
    if (bad) {
      setErr(bad);
      return;
    }
    const l: WishLantern = { wish: wish.trim(), country, name: name.trim(), lang };
    const list = saveMyLantern(l);
    setMine(list);
    setMyCountry(country);
    const c = ctrl.current;
    c?.launchWish({ label: l.wish, color: lanternColor(country) });
    c?.lookUp(6);
    setOpen(false);
    setWish("");
    setErr(null);
    setCard({ kind: "mine", lantern: l });
    onToast(t.lantern.launched);
  };

  const share = async (l: WishLantern) => {
      const url = `${window.location.origin}${lanternPath(l)}`;
      const text = t.lantern.shareText(l.name);
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({ title: t.lantern.title, text, url });
          return;
        } catch (e) {
          if ((e as DOMException)?.name === "AbortError") return;
        }
      }
      onToast((await copyText(`${text} ${url}`)) ? t.share.copied : t.share.failed);
  };

  /** 지금 마을 화면 + 소원 + 서비스 이름 포스터. 링크는 함께 공유(포스터에 주소를 넣지 않음) */
  const poster = async (l: WishLantern) => {
      const c = ctrl.current;
      if (!c || posting) return;
      setPosting(true);
      try {
        let image: ImageBitmap | undefined;
        try {
          image = await createImageBitmap(await c.capture(true));
        } catch {
          image = undefined;
        }
        const blob = await drawWishPoster({
          image,
          kicker: t.lantern.posterKicker[season],
          title: t.lantern.posterTitle(l.name),
          wish: l.wish,
          country: l.country,
          countryLabel: l.country === "XX" ? undefined : countryName(l.country, lang),
          cta: t.lantern.posterCta,
          brand: t.site.name,
        });
        image?.close();
        const file = new File([blob], "noonkkot-lantern.png", { type: "image/png" });
        const url = `${window.location.origin}${lanternPath(l)}`;
        const text = t.lantern.shareText(l.name);
        const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
        for (const data of [{ files: [file], text, url }, { files: [file] }] as ShareData[]) {
          if (nav.canShare?.(data) && typeof nav.share === "function") {
            try {
              await nav.share(data);
              if (!data.url) await copyText(`${text} ${url}`);
              return;
            } catch (e) {
              if ((e as DOMException)?.name === "AbortError") return;
            }
          }
        }
        // 공유 시트가 없으면 PNG로 내려받고 링크는 복사
        const href = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = href;
        a.download = "noonkkot-lantern.png";
        a.setAttribute("data-poster-download", "");
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(href), 4000);
        await copyText(`${text} ${url}`);
        onToast(t.v3d.saved);
      } catch {
        onToast(t.v3d.failed);
      } finally {
        setPosting(false);
      }
  };

  if (hidden) return null;
  const len = charLength(wish.trim());
  const c = card?.lantern;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="pointer-events-auto absolute left-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#ffb45c]/45 bg-night-950/80 px-3 py-1.5 text-xs font-semibold text-[#ffd59a] transition-colors hover:bg-night-900/90"
        style={{ top: HUD_TOP }}
        data-lantern-button
      >
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
          <path d="M7 5h10l-2 14H9z" fill="#ffb45c" />
          <path d="M9 2h6M10 21h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        {season === "christmas" ? t.lantern.button : t.season.lanternCta}
      </button>

      {card && c && (
        <section
          className="pointer-events-auto absolute inset-x-3 z-20 mx-auto max-w-sm rounded-2xl sm:left-auto sm:right-3 sm:mx-0 sm:w-[360px] border border-[#ffb45c]/40 bg-night-950/90 px-4 py-3 text-cream shadow-[0_10px_30px_-10px_rgba(0,0,0,0.7)]"
          style={{ bottom: CARD_BOTTOM }}
          data-lantern-card={card.kind}
          data-lantern-link={lanternPath(c)}
        >
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-[#ffd59a]">
                {card.kind === "incoming" ? t.lantern.incoming(c.name) : t.lantern.launched}
                {c.country !== "XX" && <span className="ml-1 font-normal text-cream/60">· {t.lantern.incomingFrom(countryName(c.country, lang))}</span>}
              </p>
              <p className="mt-0.5 break-words text-[15px] leading-snug" data-lantern-text>
                “{c.wish}”
              </p>
            </div>
            <button type="button" onClick={() => setCard(null)} className="-mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-cream/60 hover:bg-white/10" aria-label={t.lantern.close}>
              <svg width="12" height="12" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {card.kind === "incoming" ? (
              <button type="button" className="rounded-full bg-[#f2b644] px-3.5 py-1.5 text-xs font-bold text-night-950" onClick={() => setOpen(true)} data-lantern-myturn>
                {t.lantern.myTurn}
              </button>
            ) : (
              <button type="button" className="rounded-full bg-[#f2b644] px-3.5 py-1.5 text-xs font-bold text-night-950" onClick={() => share(c)} data-lantern-share>
                {t.lantern.share}
              </button>
            )}
            <button type="button" className="rounded-full border border-white/20 px-3.5 py-1.5 text-xs text-cream" onClick={() => poster(c)} disabled={posting} data-lantern-poster>
              {posting ? t.lantern.posterMaking : t.lantern.poster}
            </button>
          </div>
        </section>
      )}

      <Sheet open={open} title={t.lantern.title} onClose={() => setOpen(false)}>
        <form onSubmit={launch} className="grid gap-3" data-lantern-form>
          <div>
            <label htmlFor="lantern-wish" className="field-label">
              {t.lantern.wish}
            </label>
            <input
              id="lantern-wish"
              className="field"
              value={wish}
              onChange={(e) => setWish(e.target.value)}
              placeholder={t.lantern.wishPh[season]}
              maxLength={120}
              enterKeyHint="done"
              autoComplete="off"
            />
            <p className={`mt-1 text-right text-[11px] ${len > LANTERN_LIMITS.wish ? "text-[#ff9b9b]" : "text-cream/45"}`}>
              {len}/{LANTERN_LIMITS.wish}
            </p>
          </div>
          <CountrySelect id="lantern-country" value={country} onChange={setCountry} label={t.lantern.country} />
          <div>
            <label htmlFor="lantern-name" className="field-label">
              {t.lantern.name}
            </label>
            <input id="lantern-name" className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder={t.lantern.namePh} maxLength={24} autoComplete="nickname" />
          </div>
          {err && (
            <p className="text-sm text-[#ff9b9b]" data-lantern-error={err}>
              {t.lantern.errors[err]}
            </p>
          )}
          <button type="submit" className="btn-primary h-12" data-lantern-launch>
            {t.lantern.launch}
          </button>
          <p className="text-center text-xs leading-relaxed text-cream/55" data-lantern-note>
            {mine.length ? t.lantern.localNote(mine.length) : t.lantern.localNoteEmpty}
          </p>
        </form>
      </Sheet>
    </>
  );
}
