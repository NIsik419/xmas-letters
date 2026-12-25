import { describe, expect, it } from "vitest";
import { countdownToNewYear, newYearMidnight, parsePreviewDate, seasonAt } from "@/lib/season";

const kst = (y: number, m: number, d: number, h = 12, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi);

describe("연말 모드 날짜 전환(한국 시간)", () => {
  it("12/25까지 크리스마스, 12/26~31 연말, 1월 새해", () => {
    expect(seasonAt(kst(2026, 12, 1))).toBe("christmas");
    expect(seasonAt(kst(2026, 12, 25, 23, 59))).toBe("christmas");
    expect(seasonAt(kst(2026, 12, 26, 0, 0))).toBe("yearend");
    expect(seasonAt(kst(2026, 12, 31, 23, 59))).toBe("yearend");
    expect(seasonAt(kst(2027, 1, 1, 0, 0))).toBe("newyear");
    expect(seasonAt(kst(2027, 1, 31))).toBe("newyear");
    expect(seasonAt(kst(2027, 2, 1))).toBe("christmas");
    expect(seasonAt(kst(2027, 7, 10))).toBe("christmas");
  });

  it("UTC로는 아직 12/25여도 한국 시간 12/26 오전이면 연말", () => {
    // 2026-12-25T16:00Z = 한국 시간 12/26 01:00
    expect(seasonAt(Date.UTC(2026, 11, 25, 16, 0))).toBe("yearend");
    // 2026-12-31T15:30Z = 한국 시간 1/1 00:30
    expect(seasonAt(Date.UTC(2026, 11, 31, 15, 30))).toBe("newyear");
  });

  it("새해 자정까지 남은 시간(분 단위, 올림)", () => {
    expect(newYearMidnight(kst(2026, 12, 31, 21))).toBe(Date.UTC(2026, 11, 31, 15, 0));
    expect(countdownToNewYear(kst(2026, 12, 31, 21, 0))).toEqual({ days: 0, hours: 3, minutes: 0, year: 2027 });
    expect(countdownToNewYear(kst(2026, 12, 31, 23, 58) + 30_000)).toEqual({ days: 0, hours: 0, minutes: 2, year: 2027 });
    expect(countdownToNewYear(kst(2026, 12, 26, 0, 0))).toEqual({ days: 6, hours: 0, minutes: 0, year: 2027 });
    expect(countdownToNewYear(kst(2026, 12, 25, 12))).toBeNull();
    expect(countdownToNewYear(kst(2027, 1, 1, 0, 1))).toBeNull();
  });

  it("?date= 미리보기: 날짜만 주면 밤 9시, 틀린 값은 무시", () => {
    expect(parsePreviewDate("2026-12-31")).toBe(kst(2026, 12, 31, 21));
    expect(parsePreviewDate("2026-12-31T23:50")).toBe(kst(2026, 12, 31, 23, 50));
    expect(seasonAt(parsePreviewDate("2027-01-01")!)).toBe("newyear");
    for (const bad of [null, "", "2026-13-01", "2026-02-30", "26-12-31", "2026-12-31T25:00", "tomorrow", "2026-12-31;drop"]) {
      expect(parsePreviewDate(bad), String(bad)).toBeNull();
    }
  });
});
