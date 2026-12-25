import { describe, expect, it } from "vitest";
import { LANTERN_LIMITS, checkLantern, decodeLantern, encodeLantern, lanternColor, lanternPath, type WishLantern } from "@/lib/lantern";
import { coverRect } from "@/lib/seoul/poster";
import { MAX_ENCODED_LENGTH } from "@/lib/codec";

const base: WishLantern = { wish: "2027년엔 한국어로 농담하기", country: "VN", name: "Mai", lang: "ko" };

describe("소원등 링크", () => {
  it("인코딩한 링크를 그대로 되돌린다(이름 없음·영어 포함)", () => {
    for (const l of [base, { ...base, name: "", lang: "en" as const, wish: "Speak better Korean in 2027 🎉" }, { ...base, country: "XX" }]) {
      const r = decodeLantern(encodeLantern(l));
      expect(r.ok).toBe(true);
      if (r.ok) expect(r.value).toEqual({ ...l, wish: l.wish.trim(), name: l.name.trim() });
    }
    expect(lanternPath(base)).toMatch(/^\/lantern\/1/);
  });

  it("60자 소원도 링크 길이 안에 들어간다", () => {
    const enc = encodeLantern({ ...base, wish: "가".repeat(LANTERN_LIMITS.wish), name: "가".repeat(12) });
    expect(enc.length).toBeLessThan(MAX_ENCODED_LENGTH);
    expect(decodeLantern(enc).ok).toBe(true);
  });

  it("길이·금칙어·링크·전화번호·나라를 검사한다", () => {
    expect(checkLantern(base)).toBeNull();
    expect(checkLantern({ ...base, wish: "  " })).toBe("empty");
    expect(checkLantern({ ...base, wish: "가".repeat(61) })).toBe("length");
    expect(checkLantern({ ...base, wish: "🎄".repeat(60) })).toBeNull();
    expect(checkLantern({ ...base, wish: "새해엔 씨 발 그만" })).toBe("banned");
    expect(checkLantern({ ...base, wish: "f*ck 2026" })).toBe("banned");
    expect(checkLantern({ ...base, wish: "follow me insta.com" })).toBe("link");
    expect(checkLantern({ ...base, wish: "연락 010-1234-5678" })).toBe("phone");
    expect(checkLantern({ ...base, name: "병신" })).toBe("name");
    expect(checkLantern({ ...base, country: "ZZ" })).toBe("country");
  });

  it("손으로 고친 링크(금칙어, 너무 긴 소원, 깨진 값)는 열지 않는다", async () => {
    const { encodeState } = await import("@/lib/codec");
    expect(decodeLantern(encodeState({ w: "x".repeat(61), c: "US" })).ok).toBe(false);
    expect(decodeLantern(encodeState({ w: "fuck", c: "US" })).ok).toBe(false);
    expect(decodeLantern(encodeState({ w: "ok", c: "ZZ" })).ok).toBe(false);
    expect(decodeLantern("1garbage").ok).toBe(false);
    expect(decodeLantern(undefined)).toEqual({ ok: false, error: "empty" });
  });

  it("등불 색은 국기의 진한 색(흰색 건너뜀), 모르는 나라는 기본 주황", () => {
    expect(lanternColor("KR")).toBe("#cd2e3a");
    expect(lanternColor("JP")).toBe("#bc002d");
    expect(lanternColor("XX")).toBe("#ffb45c");
  });
});

describe("스토리 포스터 배치", () => {
  it("가로로 긴 마을 화면을 9:16에 꽉 채울 때 가운데를 잘라 쓴다", () => {
    const r = coverRect(1280, 800, 1080, 1920);
    expect(r.sh).toBeCloseTo(800);
    expect(r.sw).toBeCloseTo(450);
    expect(r.sx).toBeCloseTo(415);
    expect(r.sy).toBeCloseTo(0);
  });
  it("세로 휴대폰 화면(390x844)은 위아래를 조금 자른다", () => {
    const r = coverRect(780, 1688, 1080, 1920);
    expect(r.sw).toBeCloseTo(780);
    expect(r.sh / r.sw).toBeCloseTo(1920 / 1080);
    expect(r.sy).toBeGreaterThan(0);
  });
});
