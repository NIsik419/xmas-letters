import { describe, expect, it } from "vitest";
import { langFromAcceptLanguage, resolveUiLang } from "@/i18n/config";
import { dict } from "@/i18n/dict";
import { decodeCard, encodeCard } from "@/lib/card";
import { encodeState } from "@/lib/codec";
import { decodeTree, encodeTree } from "@/lib/tree";
import { cardShareText } from "@/lib/shareText";

describe("language choice", () => {
  it("reads Accept-Language", () => {
    expect(langFromAcceptLanguage("ko-KR,ko;q=0.9,en;q=0.8")).toBe("ko");
    expect(langFromAcceptLanguage("en-US,en;q=0.9")).toBe("en");
    expect(langFromAcceptLanguage("ja-JP")).toBe("en");
    expect(langFromAcceptLanguage("en;q=0.5,ko;q=0.9")).toBe("ko");
    expect(langFromAcceptLanguage(null)).toBe("ko");
  });

  it("?lang beats cookie beats header", () => {
    expect(resolveUiLang({ forced: "en", cookie: "ko", acceptLanguage: "ko" })).toBe("en");
    expect(resolveUiLang({ cookie: "en", acceptLanguage: "ko" })).toBe("en");
    expect(resolveUiLang({ forced: "xx", cookie: "zz", acceptLanguage: "en" })).toBe("en");
  });
});

describe("language inside links", () => {
  it("old links (no l) stay Korean and decode unchanged", () => {
    const old = encodeState({ v: "snowy", t: "지민", f: "서준", m: "안녕" });
    const r = decodeCard(old);
    expect(r.ok && r.value.lang).toBe("ko");
  });

  it("Korean links keep their exact old encoding", () => {
    const c = { design: "snowy" as const, to: "지민", from: "서준", message: "안녕", lang: "ko" as const };
    expect(encodeCard(c)).toBe(encodeState({ v: "snowy", t: "지민", f: "서준", m: "안녕" }));
  });

  it("English links carry l and round-trip", () => {
    const c = { design: "forest" as const, to: "Emma", from: "Noah", message: "Hi", lang: "en" as const };
    expect(decodeCard(encodeCard(c))).toEqual({ ok: true, value: c });
    const tr = { id: "abcd2345", name: "Sky", ornaments: [], lang: "en" as const };
    expect(decodeTree(encodeTree(tr))).toEqual({ ok: true, value: tr });
  });

  it("share text follows the language", () => {
    expect(cardShareText({ to: "Emma", from: "Noah" }, "en")).toMatch(/Emma|Noah/);
    expect(cardShareText({ to: "Emma", from: "Noah" }, "en")).not.toMatch(/[가-힣]/);
  });

  it("English dictionary has no Korean except the language toggle", () => {
    const flat = JSON.stringify(dict.en, (_k, v) => (typeof v === "function" ? v("X", "Y", "Z") : v));
    const korean = flat.match(/[가-힣]+/g) ?? [];
    expect(korean.every((w) => "한국어로 보기".includes(w))).toBe(true);
  });
});
