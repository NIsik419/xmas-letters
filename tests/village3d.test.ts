import { describe, expect, it } from "vitest";
import { brandBaseline, decideMode, easeInOutCubic, FrameGovernor, readFlag, STORY } from "@/lib/village3d/policy";

describe("3d mode decision", () => {
  it("reads ?3d flag", () => {
    expect(readFlag("?3d=1")).toBe("on");
    expect(readFlag("?a=b&3d=0")).toBe("off");
    expect(readFlag("")).toBeNull();
  });

  it("falls back on no webgl, software gpu, weak devices, or earlier slowness", () => {
    expect(decideMode(null, { webgl: false }).mode).toBe("classic");
    expect(decideMode(null, { webgl: true, gpu: "Google SwiftShader" }).mode).toBe("classic");
    expect(decideMode(null, { webgl: true, cores: 2 }).mode).toBe("classic");
    expect(decideMode(null, { webgl: true, memoryGb: 1 }).mode).toBe("classic");
    expect(decideMode(null, { webgl: true, fellBackThisSession: true }).mode).toBe("classic");
    expect(decideMode(null, { webgl: true, cores: 8, memoryGb: 4, gpu: "Apple GPU" }).mode).toBe("3d");
  });

  it("flags override heuristics but never force 3d without webgl", () => {
    expect(decideMode("on", { webgl: true, gpu: "SwiftShader", cores: 1 })).toMatchObject({ mode: "3d", forced: true });
    expect(decideMode("on", { webgl: false }).mode).toBe("classic");
    expect(decideMode("off", { webgl: true }).mode).toBe("classic");
  });
});

describe("frame governor", () => {
  const run = (g: FrameGovernor, fps: number, seconds: number) => {
    const events: string[] = [];
    for (let i = 0; i < fps * seconds; i++) {
      const e = g.tick(1 / fps);
      if (e) events.push(e);
    }
    return events;
  };

  it("steps quality down when slow, then asks for fallback at the bottom", () => {
    const g = new FrameGovernor(2);
    expect(run(g, 15, 4.5)).toEqual(["down", "down"]);
    expect(g.level).toBe(0);
    expect(run(g, 15, 4.5)).toEqual(["fallback"]);
  });

  it("does not fall back when merely mediocre", () => {
    const g = new FrameGovernor(0);
    expect(run(g, 30, 10)).toEqual([]);
  });

  it("steps up slowly when fast", () => {
    const g = new FrameGovernor(0);
    expect(run(g, 60, 6.5)).toEqual(["up"]);
    expect(g.level).toBe(1);
  });

  it("ignores huge gaps (tab switch)", () => {
    const g = new FrameGovernor(1);
    expect(g.tick(5)).toBeNull();
  });
});

describe("story layout", () => {
  it("keeps the brand above the bottom unsafe area", () => {
    expect(brandBaseline()).toBeLessThan(STORY.height - STORY.bottomUnsafe);
    expect(brandBaseline()).toBeGreaterThan(STORY.height / 2);
  });

  it("easing is bounded", () => {
    expect(easeInOutCubic(-1)).toBe(0);
    expect(easeInOutCubic(2)).toBe(1);
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5);
  });
});
