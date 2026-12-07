// Örnek veri üreticisi. Demo modunda ve "örnek verilerle doldur" kurulumunda aynı veri kullanılır.

import { itemsFor } from "@/core/checklist";
import type { Answer, AnswerStatus, Assessment, FindingRecord, SegmentId, Site, SiteEvidence } from "@/core/types";

/** Tekrarlanabilir sahte rastgele sayı (aynı tohum → aynı veri). */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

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
    answers[item.id] = {
      itemId: item.id,
      status,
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
