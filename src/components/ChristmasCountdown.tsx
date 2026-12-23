"use client";

import { useEffect, useState } from "react";
import Countdown from "./Countdown";
import { christmasKst, letterYearFor } from "@/lib/letter";

/** 랜딩용: 가장 가까운 크리스마스 00:00 KST까지 */
export default function ChristmasCountdown() {
  const [target, setTarget] = useState<number | null>(null);
  useEffect(() => {
    // 마운트 후에 현재 시각을 읽어야 서버/클라이언트 렌더가 어긋나지 않습니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTarget(christmasKst(letterYearFor(Date.now())));
  }, []);
  if (target === null) return <div className="h-[62px]" aria-hidden />;
  return <Countdown target={target} />;
}
