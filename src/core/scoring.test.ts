import { describe, expect, it } from "vitest";
import { itemsFor } from "./checklist";
import { areaScores, certificate, closeRecord, deriveFindings, isOverdue, overallScore, riskLevel, summarize, returnRecord, verifyRecord } from "./scoring";
import { can } from "./permissions";
import { foldTr, pgaClass } from "./hazards";
import type { Answer, AnswerStatus, Assessment } from "./types";

const NOW = new Date("2026-12-07T10:00:00Z");

function make(fill: (id: string) => AnswerStatus | null): Assessment {
  const answers: Record<string, Answer> = {};
  for (const item of itemsFor("okul")) {
    const status = fill(item.id);
    if (status) answers[item.id] = { itemId: item.id, status, answeredAt: NOW.toISOString(), answeredBy: "t" };
  }
  return { id: "a1", orgId: "o", siteId: "s", segment: "okul", assessorId: "t", startedAt: NOW.toISOString(), answers };
}

describe("risk seviyesi", () => {
  it("sınırlar doğru", () => {
    expect(riskLevel(25)).toEqual({ level: "kritik", dueDays: 7 });
    expect(riskLevel(15).level).toBe("kritik");
    expect(riskLevel(14)).toEqual({ level: "yuksek", dueDays: 30 });
    expect(riskLevel(10).level).toBe("yuksek");
    expect(riskLevel(9)).toEqual({ level: "orta", dueDays: 90 });
    expect(riskLevel(5).level).toBe("orta");
    expect(riskLevel(4)).toEqual({ level: "dusuk", dueDays: null });
  });
});

describe("puanlama", () => {
  it("hepsi uygun → 100", () => {
    const a = make(() => "uygun");
    expect(overallScore(areaScores(a))).toBe(100);
  });
  it("hepsi kısmen → 50", () => {
    expect(overallScore(areaScores(make(() => "kismen")))).toBe(50);
  });
  it("kapsam dışı puanı düşürmez", () => {
    const a = make((id) => (id.startsWith("yangin") ? "kapsam_disi" : "uygun"));
    const y = areaScores(a).find((s) => s.area === "yangin")!;
    expect(y.score).toBeNull();
    expect(overallScore(areaScores(a))).toBe(100);
  });
  it("boş değerlendirme → null", () => {
    expect(overallScore(areaScores(make(() => null)))).toBeNull();
  });
});

describe("bulgular", () => {
  it("kilitli acil çıkış kritik ve 7 gün", () => {
    const a = make((id) => (id === "yangin.04" ? "uygun_degil" : "uygun"));
    const f = deriveFindings(a);
    expect(f).toHaveLength(1);
    expect(f[0].score).toBe(20);
    expect(f[0].level).toBe("kritik");
    expect(f[0].dueAt).toBe(new Date(NOW.getTime() + 7 * 86_400_000).toISOString());
  });
  it("kısmen cevapta olasılık bir kademe düşer", () => {
    const a = make((id) => (id === "yangin.04" ? "kismen" : "uygun"));
    expect(deriveFindings(a)[0].score).toBe(15);
  });
});

describe("belge", () => {
  const drill = { lastDrillAt: "2026-05-01T00:00:00Z", nabizTestedAt: "2026-06-01T00:00:00Z" };

  it("açık kritik varken belge yok", () => {
    const a = make((id) => (id === "yangin.04" ? "uygun_degil" : "uygun"));
    const s = summarize(a, drill, NOW);
    expect(s.overall).toBeGreaterThan(90);
    expect(s.cert.level).toBe("yok");
    expect(s.cert.missing[0]).toContain("kritik");
  });
  it("tam puan + tatbikat + Nabız → Örnek", () => {
    expect(summarize(make(() => "uygun"), drill, NOW).cert.level).toBe("ornek");
  });
  it("tatbikat yoksa en fazla Temel", () => {
    expect(summarize(make(() => "uygun"), {}, NOW).cert.level).toBe("temel");
  });
  it("12 aydan eski tatbikat sayılmaz", () => {
    const r = summarize(make(() => "uygun"), { lastDrillAt: "2025-01-01T00:00:00Z" }, NOW);
    expect(r.cert.level).toBe("temel");
  });
  it("60 altı → belge yok", () => {
    const scores = areaScores(make(() => "kismen"));
    expect(certificate(50, scores, [], drill, NOW).level).toBe("yok");
  });
});

describe("bulgu takibi", () => {
  const drill = { lastDrillAt: "2026-05-01T00:00:00Z", nabizTestedAt: "2026-06-01T00:00:00Z" };
  const a = () => make((id) => (id === "yangin.04" ? "uygun_degil" : "uygun"));

  it("bulgu rapor dilinde yazılır", () => {
    expect(deriveFindings(a())[0].title).toBe("Acil çıkış kapıları kilitli ya da önleri kapalı");
  });
  it("kanıtla kapanan kritik belgeyi açar", () => {
    const rec = closeRecord(undefined, "u1", "Zincir söküldü, kapı panik bar ile değiştirildi.", undefined, NOW);
    const s = summarize(a(), drill, NOW, { "yangin.04": rec });
    expect(s.findings[0].state).toBe("kapandi");
    expect(s.cert.level).toBe("ornek");
  });
  it("devam eden kritik hâlâ belgeyi engeller", () => {
    const s = summarize(a(), drill, NOW, { "yangin.04": { state: "devam" } });
    expect(s.cert.level).toBe("yok");
  });
  it("kanıtsız kapanış reddedilir", () => {
    expect(() => closeRecord(undefined, "u1", "tamam")).toThrow();
  });
  it("gecikme hesabı", () => {
    const f = deriveFindings(a())[0];
    expect(isOverdue(f, new Date(NOW.getTime() + 8 * 86_400_000))).toBe(true);
    expect(isOverdue(f, new Date(NOW.getTime() + 6 * 86_400_000))).toBe(false);
  });
});

describe("yetkiler", () => {
  it("değerlendirici kapatamaz, müdür kapatır", () => {
    expect(can("assessor", "finding.close")).toBe(false);
    expect(can("site_admin", "finding.close")).toBe(true);
    expect(can("staff", "saha.answer")).toBe(false);
  });
});

describe("konum tehlikesi", () => {
  it("PGA sınıfları", () => {
    expect(pgaClass(0.45).zone).toBe(1);
    expect(pgaClass(0.32).label).toBe("Yüksek");
    expect(pgaClass(0.2).label).toBe("Orta");
    expect(pgaClass(0.05).zone).toBe(5);
    expect(() => pgaClass(-1)).toThrow();
  });
  it("Türkçe sadeleştirme", () => {
    expect(foldTr("Kadıköy")).toBe("Kadikoy");
    expect(foldTr("İstanbul")).toBe("Istanbul");
    expect(foldTr("Beşiktaş Çağlayan Üsküdar Göztepe")).toBe("Besiktas Caglayan Uskudar Goztepe");
  });
});

describe("hazırlık seviyesi kuralları", () => {
  const drill = { lastDrillAt: "2026-05-01T00:00:00Z", nabizTestedAt: "2026-06-01T00:00:00Z" };
  it("eksik taramaya seviye verilmez ve puan ön puandır", () => {
    const a = make(() => "uygun");
    const first = Object.keys(a.answers)[0];
    delete a.answers[first];
    const r = summarize(a, drill, NOW);
    expect(r.provisional).toBe(true);
    expect(r.cert.level).toBe("yok");
    expect(r.cert.missing[0]).toMatch(/tamamlanmalı/);
  });
  it("açık yüksek bulgu İleri ve Örnek'i engeller", () => {
    const a = make(() => "uygun");
    a.answers["yangin.05"] = { ...a.answers["yangin.05"], status: "uygun_degil", likelihood: 3, severity: 4 };
    const r = summarize(a, drill, NOW);
    expect(r.findings.some((f) => f.level === "yuksek")).toBe(true);
    expect(r.cert.level).toBe("temel");
  });
});

describe("kontrol listesi bütünlüğü", () => {
  it("her maddenin rapor cümlesi var", async () => {
    const { CHECKLIST } = await import("./checklist");
    const { FINDING_TEXT } = await import("./findings-text");
    expect(CHECKLIST.filter((i) => !FINDING_TEXT[i.id]).map((i) => i.id)).toEqual([]);
  });
  it("ev segmenti iş sürekliliği görmez, haberleşme görür", async () => {
    const { areasFor, itemsFor } = await import("./checklist");
    expect(areasFor("ev").map((a) => a.id)).not.toContain("sureklilik");
    expect(itemsFor("ev").filter((i) => i.area === "haberlesme").map((i) => i.id)).toEqual(["haberlesme.02", "haberlesme.03", "haberlesme.06"]);
    expect(itemsFor("okul").some((i) => i.id === "haberlesme.06")).toBe(false);
  });
});

describe("saha rehberi", () => {
  it("her maddenin rehberi var", async () => {
    const { CHECKLIST } = await import("./checklist");
    const { GUIDE } = await import("./guide");
    expect(CHECKLIST.filter((i) => !GUIDE[i.id]).map((i) => i.id)).toEqual([]);
    expect(Object.keys(GUIDE).length).toBe(CHECKLIST.length);
  });
});

describe("kritik bulguda iki kişi kuralı", () => {
  const drill = { lastDrillAt: "2026-05-01T00:00:00Z", nabizTestedAt: "2026-06-01T00:00:00Z" };
  const a = () => make((id) => (id === "yangin.04" ? "uygun_degil" : "uygun"));
  it("kritik bulgu kapatılınca onaya gider ve seviye açılmaz", () => {
    const rec = closeRecord(undefined, "Ayşe", "Zincir söküldü, panik bar takıldı.", undefined, NOW, { byUid: "u1", level: "kritik" });
    expect(rec.state).toBe("dogrulama");
    expect(summarize(a(), drill, NOW, { "yangin.04": rec }).cert.level).toBe("yok");
  });
  it("kapatan kişi kendi kapattığını onaylayamaz", () => {
    const rec = closeRecord(undefined, "Ayşe", "Zincir söküldü, panik bar takıldı.", undefined, NOW, { byUid: "u1", level: "kritik" });
    expect(() => verifyRecord(rec, "Ayşe", "u1", NOW)).toThrow();
    const ok = verifyRecord(rec, "Mehmet", "u2", NOW);
    expect(ok.state).toBe("kapandi");
    expect(summarize(a(), drill, NOW, { "yangin.04": ok }).cert.level).toBe("ornek");
  });
  it("geri gönderilen bulgu devam eder, yeniden kapanışta not temizlenir", () => {
    const rec = closeRecord(undefined, "Ayşe", "Zincir söküldü, panik bar takıldı.", undefined, NOW, { byUid: "u1", level: "kritik" });
    const back = returnRecord(rec, "Dolap hâlâ kapının önünde.");
    expect(back.state).toBe("devam");
    expect(closeRecord(back, "Ayşe", "Dolap da kaldırıldı, kapı açık.", undefined, NOW, { byUid: "u1", level: "kritik" }).returnNote).toBeUndefined();
  });
  it("kritik olmayan bulgu doğrudan kapanır", () => {
    expect(closeRecord(undefined, "Ayşe", "Söndürücüler dolduruldu.", undefined, NOW, { level: "orta" }).state).toBe("kapandi");
  });
});

describe("kontrol edilemedi", () => {
  it("tamamlanmaya ve puana sayılmaz", () => {
    const a = make(() => "uygun");
    const id = Object.keys(a.answers)[0];
    a.answers[id] = { ...a.answers[id], status: "kontrol_edilemedi", note: "Oda kilitli" };
    const r = summarize(a, { lastDrillAt: "2026-05-01T00:00:00Z" }, NOW);
    expect(r.provisional).toBe(true);
    expect(r.overall).toBe(100);
    expect(r.cert.level).toBe("yok");
  });
});

describe("kurum türüne göre metinler", () => {
  it("şirket ve ev karşılıkları eksiksiz ve maddeler o türde var", async () => {
    const { VARIANT_IDS, variant } = await import("./variants");
    const { itemsFor, itemFor, areasFor } = await import("./checklist");
    for (const [seg, ids] of Object.entries(VARIANT_IDS)) {
      const present = new Set(itemsFor(seg as never).map((i) => i.id));
      for (const id of ids!) {
        expect(present.has(id), `${seg} ${id}`).toBe(true);
        const v = variant(id, seg as never)!;
        expect([v.question, v.look, v.ok, v.partial, v.bad, v.finding].every((x) => x.length > 3)).toBe(true);
      }
    }
    expect(itemFor("koruma.02", "kurum")!.question).toMatch(/mobbing/);
    expect(itemFor("koruma.02", "okul")!.question).toMatch(/akran/);
    expect(areasFor("kurum").find((a) => a.id === "koruma")!.name).toMatch(/Çalışan/);
    expect(itemFor("erisim.01", "kurum")!.basis).not.toMatch(/MEB/);
  });
  it("şirket bulgusu şirket diliyle yazılır", () => {
    const a = make((id) => (id === "koruma.02" ? "uygun_degil" : "uygun"));
    a.segment = "kurum";
    const f = deriveFindings(a).find((x) => x.itemId === "koruma.02")!;
    expect(f.title).toMatch(/mobbing/);
  });
});

describe("yönetici özeti", () => {
  it("kritik önce gelir, hüküm cümlesi ve CSV doğru", async () => {
    const { portfolio, verdict, findingsCsv } = await import("./portfolio");
    const bad = make((id) => (id === "yangin.04" ? "uygun_degil" : id === "afet.01" ? "kismen" : "uygun"));
    const good = make(() => "uygun");
    const site = (id: string, name: string, headcount?: number) => ({ id, orgId: "o", name, headcount });
    const rows = [
      { site: site("a", "A kampüsü", 100), evidence: {}, s: summarize(bad, {}, NOW) },
      { site: site("b", "B kampüsü", 300), evidence: { lastDrillAt: "2026-05-01T00:00:00Z" }, s: summarize(good, { lastDrillAt: "2026-05-01T00:00:00Z" }, NOW) },
    ];
    const p = portfolio(rows, NOW);
    expect(p.openCritical).toBe(1);
    expect(p.priorities[0].finding.level).toBe("kritik");
    expect(p.ranking[0].site.id).toBe("a");
    expect(p.noDrill.map((x) => x.id)).toEqual(["a"]);
    expect(p.avgScore).toBeGreaterThan(rows[0].s.overall!);
    expect(verdict(p, "kampüs")).toMatch(/A kampüsü/);
    const csv = findingsCsv(rows, (a) => a);
    expect(csv.startsWith("﻿Yer;Alan;Bulgu")).toBe(true);
    expect(csv.split("\r\n").length).toBe(1 + rows[0].s.findings.length);
  });
});
