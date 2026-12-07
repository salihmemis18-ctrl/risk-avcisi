// Demo deposu: veriler tarayıcıda (localStorage) tutulur.
// Saha ekranında verilen cevap, panelde anında görünür. İnternet gerekmez.

import { itemsFor } from "@/core/checklist";
import type { Answer, AnswerStatus, Assessment, FindingRecord, Org, Site, SiteEvidence } from "@/core/types";
import type { Repo } from "./repo";

const KEY = "ra.demo.v3";

interface DemoDb {
  orgs: Org[];
  sites: Site[];
  assessments: Assessment[];
  evidence: Record<string, SiteEvidence>;
  findings: Record<string, Record<string, FindingRecord>>;
}

/** Tekrarlanabilir sahte rastgele sayı (aynı tohum → aynı demo). */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function seedAssessment(site: Site, seed: number, fillRatio: number, quality: number): Assessment {
  const r = rng(seed);
  const items = itemsFor("okul");
  const answers: Record<string, Answer> = {};
  const started = new Date("2026-11-30T08:00:00Z");
  const limit = Math.round(items.length * fillRatio);
  items.slice(0, limit).forEach((item, i) => {
    const x = r();
    let status: AnswerStatus = x < quality ? "uygun" : x < quality + 0.15 ? "kismen" : "uygun_degil";
    if (r() < 0.04) status = "kapsam_disi";
    answers[item.id] = {
      itemId: item.id,
      status,
      answeredAt: new Date(started.getTime() + i * 6 * 60_000).toISOString(),
      answeredBy: "demo-assessor",
    };
  });
  return {
    id: `as-${site.id}`,
    orgId: site.orgId,
    siteId: site.id,
    segment: "okul",
    assessorId: "demo-assessor",
    startedAt: started.toISOString(),
    answers,
  };
}

function seed(): DemoDb {
  const org: Org = { id: "ornek", name: "Örnek Koleji", segment: "okul" };
  const sites: Site[] = [
    { id: "kadikoy", orgId: "ornek", name: "Kadıköy kampüsü", district: "Kadıköy", headcount: 1240 },
    { id: "atasehir", orgId: "ornek", name: "Ataşehir kampüsü", district: "Ataşehir", headcount: 860 },
    { id: "beylikduzu", orgId: "ornek", name: "Beylikdüzü kampüsü", district: "Beylikdüzü", headcount: 610 },
  ];
  // Kadıköy yarım: saha taraması buradan devam eder. Acil çıkış maddesi boş bırakılır.
  const kadikoy = seedAssessment(sites[0], 7, 0.6, 0.72);
  delete kadikoy.answers["yangin.04"];
  return {
    orgs: [org],
    sites,
    assessments: [kadikoy, seedAssessment(sites[1], 11, 1, 0.86), seedAssessment(sites[2], 23, 1, 0.62)],
    evidence: {
      "ornek/kadikoy": { lastDrillAt: "2026-03-12T09:00:00Z" },
      "ornek/atasehir": { lastDrillAt: "2026-10-02T09:00:00Z", nabizTestedAt: "2026-10-02T09:30:00Z" },
      "ornek/beylikduzu": {},
    },
    findings: {
      // Beylikdüzü'nde bir bulgu üzerinde çalışılıyor: eylem ekranı boş görünmesin.
      "ornek/beylikduzu": { "afet.01": { state: "devam", owner: "Murat Hoca (teknik)", startedAt: "2026-12-01T09:00:00Z" } },
    },
  };
}

function load(): DemoDb {
  if (typeof window === "undefined") return seed();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DemoDb;
  } catch {
    /* bozuk veri → yeniden tohumla */
  }
  const db = seed();
  save(db);
  return db;
}

function save(db: DemoDb) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* depolama kapalıysa demo yine çalışır, yalnızca kalıcı olmaz */
  }
}

export function createDemoRepo(): Repo {
  return {
    mode: "demo",
    async getOrg(orgId) {
      return load().orgs.find((o) => o.id === orgId) ?? null;
    },
    async listSites(orgId) {
      return load().sites.filter((s) => s.orgId === orgId);
    },
    async getSite({ orgId, siteId }) {
      return load().sites.find((s) => s.orgId === orgId && s.id === siteId) ?? null;
    },
    async latestAssessment({ orgId, siteId }) {
      const list = load().assessments.filter((a) => a.orgId === orgId && a.siteId === siteId);
      return list.sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] ?? null;
    },
    async saveAnswer(ref, answer) {
      const db = load();
      const a = db.assessments.find((x) => x.id === ref.id && x.orgId === ref.orgId);
      if (!a) throw new Error("Değerlendirme bulunamadı");
      a.answers[answer.itemId] = answer;
      save(db);
    },
    async getEvidence({ orgId, siteId }) {
      return load().evidence[`${orgId}/${siteId}`] ?? {};
    },
    async setEvidence({ orgId, siteId }, ev) {
      const db = load();
      db.evidence[`${orgId}/${siteId}`] = ev;
      save(db);
    },
    async getFindingRecords({ orgId, siteId }) {
      return load().findings?.[`${orgId}/${siteId}`] ?? {};
    },
    async setFindingRecord({ orgId, siteId }, itemId, rec) {
      const db = load();
      db.findings ??= {};
      const key = `${orgId}/${siteId}`;
      db.findings[key] = { ...(db.findings[key] ?? {}), [itemId]: rec };
      save(db);
    },
    async reset() {
      save(seed());
    },
  };
}
