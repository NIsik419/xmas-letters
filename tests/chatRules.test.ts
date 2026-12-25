import { describe, expect, it } from "vitest";
import {
  BURST_MAX_ATTEMPTS,
  MIN_INTERVAL_MS,
  MUTE_MS,
  checkMessage,
  checkNick,
  containsLink,
  containsPhone,
  emptyRate,
  normalizeText,
  rateCheck,
} from "@/lib/chat/rules";

describe("채팅 규칙", () => {
  it("공백·제어 문자를 정리한다", () => {
    expect(normalizeText("  hi\u200b\n\nthere   ")).toBe("hi there");
  });

  it("닉네임 2~12자, 글자·숫자로 시작", () => {
    expect(checkNick("민지")).toBeNull();
    expect(checkNick("Alex_99")).toBeNull();
    expect(checkNick("A")).toBe("nick_length");
    expect(checkNick("가나다라마바사아자차카타파")).toBe("nick_length");
    expect(checkNick("<script>")).toBe("nick_chars");
    expect(checkNick("sh1t")).toBe("nick_banned");
    expect(checkNick("Admin")).toBe("nick_banned");
    expect(checkNick("abc.com")).toBe("nick_banned");
  });

  it("링크와 전화번호를 알아본다", () => {
    for (const s of ["https://a.b", "www.example", "go to example.com", "t.me/abc", "naver . com", "abc.co.kr"]) expect(containsLink(s), s).toBe(true);
    for (const s of ["see you at 3.30", "Seoul is cold", "e.g. hotteok", "v1.2"]) expect(containsLink(s), s).toBe(false);
    for (const s of ["010-1234-5678", "01012345678", "+82 10 1234 5678", "(02) 123-4567"]) expect(containsPhone(s), s).toBe(true);
    for (const s of ["100000000원", "2026 12 25", "12:30", "1234"]) expect(containsPhone(s), s).toBe(false);
  });

  it("메시지 검사", () => {
    expect(checkMessage("Merry Christmas! 메리 크리스마스 🎄")).toBeNull();
    expect(checkMessage("   ")).toBe("empty");
    expect(checkMessage("가".repeat(201))).toBe("length");
    expect(checkMessage("🎄".repeat(200))).toBeNull();
    expect(checkMessage("ㅅ ㅂ")).toBe("banned");
    expect(checkMessage(42)).toBe("empty");
  });

  it("2초 제한, 반복 금지, 몰아 보내면 잠시 막기", () => {
    let s = emptyRate();
    let r = rateCheck(s, 10_000, "hi");
    expect(r.ok).toBe(true);
    s = r.state;
    r = rateCheck(s, 10_000 + MIN_INTERVAL_MS - 1, "yo");
    expect(r).toMatchObject({ ok: false, code: "rate", retryIn: 1 });
    s = r.state;
    r = rateCheck(s, 10_000 + MIN_INTERVAL_MS + 10, "HI!");
    expect(r).toMatchObject({ ok: false, code: "dup" });
    s = r.state;
    r = rateCheck(s, 10_000 + MIN_INTERVAL_MS + 20, "new");
    expect(r.ok).toBe(true);

    let t = emptyRate();
    let last: ReturnType<typeof rateCheck> = rateCheck(t, 0, "x");
    for (let i = 1; i <= BURST_MAX_ATTEMPTS; i++) {
      t = last.state;
      last = rateCheck(t, i * 100, `x${i}`);
    }
    expect(last).toMatchObject({ ok: false, code: "muted", retryIn: MUTE_MS });
    expect(rateCheck(last.state, 20_000, "later")).toMatchObject({ ok: false, code: "muted" });
    expect(rateCheck(last.state, BURST_MAX_ATTEMPTS * 100 + MUTE_MS + 1, "later").ok).toBe(true);
  });
});
