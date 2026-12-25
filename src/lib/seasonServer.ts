import { headers } from "next/headers";
import { PREVIEW_HEADER, parsePreviewDate, seasonAt, type Season } from "./season";

/** 서버 화면용: 지금(또는 ?date= 미리보기) 시각과 계절. offset은 미리보기 시각 - 실제 시각 */
export async function getSeasonInfo(): Promise<{ season: Season; now: number; offset: number }> {
  const real = Date.now();
  let preview: number | null = null;
  try {
    preview = parsePreviewDate((await headers()).get(PREVIEW_HEADER));
  } catch {
    preview = null;
  }
  const now = preview ?? real;
  return { season: seasonAt(now), now, offset: preview === null ? 0 : preview - real };
}
