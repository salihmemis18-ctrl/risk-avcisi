// Örnek veri üreticisi. Demo modunda ve "örnek verilerle doldur" kurulumunda aynı veri kullanılır.

import { itemsFor } from "@/core/checklist";
import { defaultBuilding } from "@/core/building";
import type { Answer, AnswerStatus, Assessment, FindingRecord, SegmentId, Site, SiteEvidence } from "@/core/types";

/** Tekrarlanabilir sahte rastgele sayı (aynı tohum → aynı veri). */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

/** Örnek verideki bulgu yerleri. */
const ZONES: Record<SegmentId, string[]> = {
  okul: ["A blok zemin kat", "A blok 1. kat", "A blok 2. kat", "B blok 1. kat", "Spor salonu"],
  kurum: ["Üretim alanı", "İdari bina 1. kat", "İdari bina 2. kat", "Depo"],
  kobi: ["Mutfak", "Salon", "Depo"],
  ev: ["Mutfak", "Salon", "Çocuk odası", "Yatak odası"],
};
/** Yeri belli maddeler: mutfak eksiği mutfakta, kazan eksiği kazan dairesinde görünür. */
const FIXED_ZONE: Record<string, Record<SegmentId, string>> = {
  "yangin.05": { okul: "Yemekhane", kurum: "Yemekhane", kobi: "Mutfak", ev: "Mutfak" },
  "teknik.03": { okul: "Kazan dairesi", kurum: "Kazan dairesi", kobi: "Mutfak", ev: "Mutfak" },
  "teknik.01": { okul: "Kazan dairesi", kurum: "Üretim alanı", kobi: "Mutfak", ev: "Salon" },
};
/** Yeri anlamlı olan alanlar (çevre, siber gibi alanlar bina geneli). */
const ZONED = new Set(["bina", "yangin", "afet", "teknik", "saglik"]);
/** Bir yere bağlı olmayan maddeler (plan, yöntem, stok). */
const NO_ZONE = new Set(["afet.02", "afet.03", "afet.04", "saglik.01", "saglik.03", "bina.01"]);

export function seedAnswers(
  segment: SegmentId,
  seed: number,
  fillRatio: number,
  quality: number,
  answeredBy: string,
  start = new Date("2026-11-30T08:00:00Z"),
): Record<string, Answer> {
  const r = rng(seed);
  const items = itemsFor(segment);
  const answers: Record<string, Answer> = {};
  const limit = Math.round(items.length * fillRatio);
  items.slice(0, limit).forEach((item, i) => {
    const x = r();
    let status: AnswerStatus = x < quality ? "uygun" : x < quality + 0.15 ? "kismen" : "uygun_degil";
    if (r() < 0.04) status = "kapsam_disi";
    const zones = ZONES[segment];
    const weak = status === "kismen" || status === "uygun_degil";
    answers[item.id] = {
      itemId: item.id,
      status,
      ...(weak && ZONED.has(item.area) && !NO_ZONE.has(item.id) ? { zone: FIXED_ZONE[item.id]?.[segment] ?? zones[(i * 7 + seed) % zones.length] } : {}),
      answeredAt: new Date(start.getTime() + i * 6 * 60_000).toISOString(),
      answeredBy,
    };
  });
  return answers;
}

export interface SeedSite {
  site: Omit<Site, "id" | "orgId">;
  key: string;
  answers: Record<string, Answer>;
  evidence: SiteEvidence;
  findings: Record<string, FindingRecord>;
}

/** Örnek okul: üç kampüs, biri yarım taranmış. */
export function sampleSchool(answeredBy: string): SeedSite[] {
  const kadikoy = seedAnswers("okul", 7, 0.6, 0.72, answeredBy);
  delete kadikoy["yangin.04"]; // saha taraması buradan devam etsin
  return [
    {
      key: "kadikoy",
      site: { name: "Kadıköy kampüsü", district: "Kadıköy", headcount: 1240 },
      answers: kadikoy,
      evidence: { lastDrillAt: "2026-03-12T09:00:00Z" },
      findings: {},
    },
    {
      key: "atasehir",
      site: { name: "Ataşehir kampüsü", district: "Ataşehir", headcount: 860 },
      answers: seedAnswers("okul", 11, 1, 0.86, answeredBy),
      evidence: { lastDrillAt: "2026-10-02T09:00:00Z", nabizTestedAt: "2026-10-02T09:30:00Z" },
      findings: {},
    },
    {
      key: "beylikduzu",
      site: { name: "Beylikdüzü kampüsü", district: "Beylikdüzü", headcount: 610 },
      answers: seedAnswers("okul", 23, 1, 0.62, answeredBy),
      evidence: {},
      findings: { "afet.01": { state: "devam", owner: "Murat Hoca (teknik)", startedAt: "2026-12-01T09:00:00Z" } },
    },
  ];
}

export function emptyAssessment(orgId: string, siteId: string, segment: SegmentId, assessorId: string): Omit<Assessment, "id"> {
  return { orgId, siteId, segment, assessorId, startedAt: new Date().toISOString(), answers: {} };
}

/** Örnek holding: genel merkez, fabrika, depo. */
export function sampleCompany(answeredBy: string): SeedSite[] {
  const hq = seedAnswers("kurum", 5, 1, 0.84, answeredBy);
  const plant = seedAnswers("kurum", 17, 0.7, 0.66, answeredBy);
  return [
    {
      key: "genel-merkez",
      site: { name: "Genel merkez", province: "İstanbul", district: "Şişli", headcount: 420 },
      answers: hq,
      evidence: { lastDrillAt: "2026-09-18T09:00:00Z", nabizTestedAt: "2026-09-18T09:20:00Z" },
      findings: {},
    },
    {
      key: "gebze-fabrika",
      site: { name: "Gebze fabrikası", province: "Kocaeli", district: "Gebze", headcount: 680 },
      answers: plant,
      evidence: { lastDrillAt: "2026-04-03T09:00:00Z" },
      findings: { "teknik.01": { state: "devam", owner: "Bakım şefi", startedAt: "2026-12-02T09:00:00Z", cost: "orta" } },
    },
    {
      key: "hadimkoy-depo",
      site: { name: "Hadımköy lojistik deposu", province: "İstanbul", district: "Arnavutköy", headcount: 150 },
      answers: seedAnswers("kurum", 29, 1, 0.6, answeredBy),
      evidence: {},
      findings: { "afet.01": { state: "acik", owner: "Depo müdürü", cost: "dusuk" } },
    },
  ];
}

/** Örnek KOBİ: iki şubeli lokanta. */
export function sampleBusiness(answeredBy: string): SeedSite[] {
  return [
    {
      key: "kadikoy-sube",
      site: { name: "Kadıköy şubesi", province: "İstanbul", district: "Kadıköy", headcount: 18 },
      answers: seedAnswers("kobi", 3, 1, 0.78, answeredBy),
      evidence: { lastDrillAt: "2026-06-10T09:00:00Z" },
      findings: {},
    },
    {
      key: "besiktas-sube",
      site: { name: "Beşiktaş şubesi", province: "İstanbul", district: "Beşiktaş", headcount: 12 },
      answers: seedAnswers("kobi", 13, 0.55, 0.65, answeredBy),
      evidence: {},
      findings: {},
    },
  ];
}

/** Örnek aile: tek ev. */
export function sampleFamily(answeredBy: string): SeedSite[] {
  return [
    {
      key: "evimiz",
      site: { name: "Evimiz", province: "İstanbul", district: "Üsküdar", headcount: 4 },
      answers: seedAnswers("ev", 9, 1, 0.6, answeredBy),
      evidence: {},
      findings: { "afet.01": { state: "devam", owner: "Baba", startedAt: "2026-12-05T09:00:00Z", cost: "dusuk" } },
    },
  ];
}

export function sampleFor(segment: SegmentId, answeredBy: string): SeedSite[] {
  return sampleRaw(segment, answeredBy).map((x) => ({ ...x, site: { ...x.site, building: defaultBuilding(segment) } }));
}

function sampleRaw(segment: SegmentId, answeredBy: string): SeedSite[] {
  if (segment === "kurum") return sampleCompany(answeredBy);
  if (segment === "kobi") return sampleBusiness(answeredBy);
  if (segment === "ev") return sampleFamily(answeredBy);
  return sampleSchool(answeredBy);
}

/** Tanıtımdaki örnek kurumlar. */
export const DEMO_ORGS: Record<SegmentId, { id: string; name: string; classes: string[] }> = {
  okul: { id: "ornek", name: "Örnek Koleji", classes: ["3-B"] },
  kurum: { id: "ornek-holding", name: "Örnek Holding", classes: ["Muhasebe"] },
  kobi: { id: "ornek-lokanta", name: "Örnek Lokanta", classes: ["Mutfak"] },
  ev: { id: "yilmaz-ailesi", name: "Yılmaz ailesi", classes: [] },
};
