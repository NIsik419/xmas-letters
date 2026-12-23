"use client";

import { useEffect, useState } from "react";
import CountryRanking from "./CountryRanking";
import { listMyTrees } from "@/lib/myTrees";
import { rankCountries } from "@/lib/seoul/countries";
import { useI18n } from "@/i18n/client";

/**
 * 이 기기에 있는 내 트리들의 나라를 모아 보여 주는 보드.
 * 서버가 없어 전체 순위 대신 "내 트리에 다녀간 나라"를 셉니다.
 */
export default function SeoulBoard() {
  const { t } = useI18n();
  const [ranking, setRanking] = useState<Array<{ code: string; count: number }> | null>(null);
  useEffect(() => {
    const trees = listMyTrees();
    // 내 트리 목록은 브라우저 저장소에서만 읽을 수 있어요.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRanking(trees.length ? rankCountries(trees.flatMap((tr) => [tr.country, ...tr.ornaments.map((o) => o.country)])) : null);
  }, []);
  if (!ranking) return null;
  return <CountryRanking ranking={ranking} title={t.seoul.boardTitle} note={t.seoul.rankNote} />;
}
