"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { seasonAt, type Season } from "@/lib/season";

type SeasonCtx = { season: Season; offset: number };
const Ctx = createContext<SeasonCtx>({ season: "christmas", offset: 0 });

/** 서버가 정한 계절과 미리보기 시차를 브라우저에 넘김 */
export function SeasonProvider({ season, offset, children }: { season: Season; offset: number; children: React.ReactNode }) {
  return <Ctx.Provider value={{ season, offset }}>{children}</Ctx.Provider>;
}

export function useSeason(): SeasonCtx & { nowMs: () => number } {
  const v = useContext(Ctx);
  return { ...v, nowMs: () => Date.now() + v.offset };
}

/** 1분마다 다시 읽는 지금 시각(미리보기 시차 포함). 처음 렌더에서는 null */
export function useMinuteClock(): number | null {
  const { offset } = useContext(Ctx);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now() + offset);
    tick();
    // 다음 정각 분에 맞춰 1분 간격으로
    let interval = 0;
    const first = window.setTimeout(() => {
      tick();
      interval = window.setInterval(tick, 60_000);
    }, 60_000 - ((Date.now() + offset) % 60_000) + 50);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
    };
  }, [offset]);
  return now;
}

export function useLiveSeason(): Season {
  const { season } = useContext(Ctx);
  const now = useMinuteClock();
  return now === null ? season : seasonAt(now);
}
