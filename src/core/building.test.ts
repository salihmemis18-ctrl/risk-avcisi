import { describe, expect, it } from "vitest";
import { cellKey, defaultBuilding, parseBuilding, placeFindings, quakeView } from "./building";
import type { Finding } from "./types";

const f = (itemId: string, zone?: string): Finding => ({ id: itemId, itemId, area: "afet", title: itemId, question: "", level: "yuksek", score: 12, dueDays: 30, openedAt: "", dueAt: null, state: "acik", zone });

describe("bina modeli", () => {
  const b = defaultBuilding("okul");
  it("bulguyu blok ve kata yerleştirir", () => {
    const p = placeFindings(b, [f("afet.01", "A blok 1. kat"), f("bina.04", "a blok zemin kat"), f("teknik.03", "Kazan dairesi"), f("x", "Bahçe"), f("y")]);
    expect(p.cells.get(cellKey(0, 1))?.[0].itemId).toBe("afet.01");
    expect(p.cells.get(cellKey(0, 0))?.[0].itemId).toBe("bina.04");
    expect(p.cells.get(cellKey(4, -1))?.[0].itemId).toBe("teknik.03");
    expect(p.general.map((x) => x.itemId)).toEqual(["x", "y"]);
  });
  it("katı yazılmamışsa bloğa ama kat belirsiz olarak yerleşir", () => {
    const p = placeFindings(b, [f("afet.01", "B blok")]);
    expect(p.cells.get(cellKey(1, -1))).toHaveLength(1);
  });
  it("metinden model okur", () => {
    const m = parseBuilding("A blok: Bodrum, Zemin kat, 1. kat\nSpor salonu\n\n");
    expect(m.blocks).toEqual([{ name: "A blok", floors: ["Bodrum", "Zemin kat", "1. kat"] }, { name: "Spor salonu", floors: [] }]);
  });
  it("deprem görünümü sarsıntı ve sonrasını ayırır, performans eksikse söyler", () => {
    const q = quakeView([f("afet.01"), f("teknik.03"), f("siber.02")], { "bina.01": { status: "uygun_degil" } });
    expect(q.during.map((x) => x.itemId)).toEqual(["afet.01"]);
    expect(q.after.map((x) => x.itemId)).toEqual(["teknik.03"]);
    expect(q.performance).toBe("eksik");
  });
});
