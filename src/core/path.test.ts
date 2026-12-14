import { describe, expect, it } from "vitest";
import { guidePath } from "./path";

describe("yol gösterici", () => {
  it("hiç taranmamış yerde ilk adım taramaya başlamak", () => {
    const s = guidePath({ segment: "okul", answered: 0, total: 60, findings: [], activeChains: 0, evidence: {} });
    expect(s.find((x) => !x.done)?.id).toBe("basla");
    expect(s.filter((x) => x.done)).toHaveLength(0);
  });
  it("tarama yarımken sonraki adımlar tamam sayılmaz", () => {
    const s = guidePath({ segment: "okul", answered: 30, total: 60, findings: [], activeChains: 0, evidence: {} });
    expect(s.find((x) => !x.done)?.id).toBe("bitir");
    expect(s.find((x) => x.id === "zincir")?.done).toBe(false);
  });
  it("her şey tamamsa açık adım kalmaz", () => {
    const now = new Date("2026-12-14");
    const s = guidePath({ segment: "ev", answered: 40, total: 40, findings: [], activeChains: 0, evidence: { lastDrillAt: "2026-11-01", nabizTestedAt: "2026-11-01" }, now });
    expect(s.every((x) => x.done)).toBe(true);
  });
});
