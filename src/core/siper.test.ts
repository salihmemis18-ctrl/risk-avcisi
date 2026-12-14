import { describe, expect, it } from "vitest";
import { analyzeChains, breakPlan } from "./siper";
import type { Finding } from "./types";

const f = (itemId: string, extra: Partial<Finding> = {}): Finding => ({
  id: itemId, itemId, area: itemId.split(".")[0] as Finding["area"], title: itemId, question: "", level: "orta",
  score: 9, dueDays: 30, openedAt: "", dueAt: null, state: "acik", ...extra,
});
const all = (ids: string[]) => new Set(ids);

describe("SİPER zincirleri", () => {
  it("tek zayıf halka zincir oluşturmaz", () => {
    expect(analyzeChains("okul", [f("yangin.04")], all(["yangin.04", "yangin.03"]))).toHaveLength(0);
  });
  it("iki zayıf halka tahliye zincirini açar, biri kapanınca kırılır", () => {
    const c = analyzeChains("okul", [f("yangin.04"), f("acil.05")], all([]));
    expect(c.map((x) => x.def.id)).toContain("tahliye");
    const closed = analyzeChains("okul", [f("yangin.04"), f("acil.05", { state: "kapandi" })], all([]));
    expect(closed.map((x) => x.def.id)).not.toContain("tahliye");
  });
  it("aynı yerdeki halkalar zinciri kritik yapar", () => {
    const c = analyzeChains("okul", [f("yangin.04", { zone: "B blok" }), f("yangin.03", { zone: "B blok" })], all([]));
    const t = c.find((x) => x.def.id === "tahliye")!;
    expect(t.level).toBe("kritik");
    expect(t.hotZones).toEqual(["B blok"]);
  });
  it("çapa halkası yoksa özel gereksinim zinciri oluşmaz", () => {
    const c = analyzeChains("okul", [f("yangin.04"), f("yangin.03")], all(["acil.04"]));
    expect(c.map((x) => x.def.id)).not.toContain("ozel");
  });
  it("kırma planı ortak halkayı öne alır ve tüm zincirleri kırar", () => {
    const fs = [f("yangin.04"), f("yangin.03"), f("acil.04")];
    const c = analyzeChains("okul", fs, all([]));
    const plan = breakPlan(c);
    expect(plan[0].finding.itemId).toMatch(/yangin.0[34]|acil.04/);
    const broken = new Set(plan.flatMap((p) => p.breaks.map((b) => b.id)));
    expect(c.every((x) => broken.has(x.def.id))).toBe(true);
  });
  it("aile segmentinde kurum zincirleri çıkmaz", () => {
    const c = analyzeChains("ev", [f("koruma.01"), f("koruma.02")], all([]));
    expect(c.map((x) => x.def.id)).not.toContain("cocuk");
  });
});
