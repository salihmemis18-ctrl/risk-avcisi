import { describe, expect, it } from "vitest";
import { emptyAssessment } from "@/data/seed";
import { deriveFindings } from "./scoring";
import { optimize, runScenario, SCENARIOS, scoreIf } from "./scenarios";
import type { Answer, AnswerStatus } from "./types";

const ans = (itemId: string, status: AnswerStatus): Answer => ({ itemId, status, likelihood: 3, severity: 4, answeredAt: "2026-12-01T00:00:00Z", answeredBy: "x" });

function assess(map: Record<string, AnswerStatus>) {
  const a = { ...emptyAssessment("o", "s", "okul", "x"), id: "a1" };
  a.answers = Object.fromEntries(Object.entries(map).map(([k, v]) => [k, ans(k, v)]));
  return a;
}

describe("senaryo laboratuvarı", () => {
  const yangin = SCENARIOS.find((s) => s.id === "yangin")!;
  it("ilk kopan adımı bulur ve hazırlığı hesaplar", () => {
    const a = assess({ "yangin.01": "uygun", "yangin.04": "uygun_degil", "yangin.03": "kismen", "yangin.02": "uygun" });
    const r = runScenario(yangin, "okul", a, deriveFindings(a));
    expect(r.steps[r.breakAt!].step.name).toBe("Tahliye");
    expect(r.covered).toBe(4);
    expect(r.readiness).toBe(Math.round((2 + 0 + 1 + 2) / 8 * 100));
  });
  it("taranmamış senaryoda hazırlık yok", () => {
    const a = assess({});
    expect(runScenario(yangin, "okul", a, []).readiness).toBeNull();
  });
});

describe("önlem optimizasyonu", () => {
  it("puanı artıran işleri sıralar ve bütçeyi aşmaz", () => {
    const a = assess({ "yangin.04": "uygun_degil", "afet.01": "kismen", "siber.02": "uygun_degil", "bina.03": "uygun" });
    const f = deriveFindings(a);
    const o = optimize(a, f, 6);
    expect(o.steps.length).toBeGreaterThan(0);
    expect(o.steps.filter((s) => s.finding.level !== "kritik").reduce((t, s) => t + s.units, 0)).toBeLessThanOrEqual(6);
    const last = o.steps[o.steps.length - 1].scoreAfter;
    expect(last).toBeGreaterThan(o.base!);
    expect(scoreIf(a, ["yangin.04", "afet.01", "siber.02"])).toBe(100);
  });
});
