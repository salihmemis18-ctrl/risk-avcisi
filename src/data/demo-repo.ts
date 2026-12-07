// Demo deposu: veriler tarayıcıda (localStorage) tutulur.
// Saha ekranında verilen cevap, panelde anında görünür. İnternet gerekmez.

import type { Assessment, FindingRecord, Org, Site, SiteEvidence } from "@/core/types";
import type { Repo } from "./repo";
import { emptyAssessment, sampleSchool } from "./seed";

const KEY = "ra.demo.v3";

interface DemoDb {
  orgs: Org[];
  sites: Site[];
  assessments: Assessment[];
  evidence: Record<string, SiteEvidence>;
  findings: Record<string, Record<string, FindingRecord>>;
}

function seed(): DemoDb {
  const orgId = "ornek";
  const db: DemoDb = {
    orgs: [{ id: orgId, name: "Örnek Koleji", segment: "okul" }],
    sites: [],
    assessments: [],
    evidence: {},
    findings: {},
  };
  for (const s of sampleSchool("demo-assessor")) {
    db.sites.push({ id: s.key, orgId, ...s.site });
    db.assessments.push({
      ...emptyAssessment(orgId, s.key, "okul", "demo-assessor"),
      id: `as-${s.key}`,
      startedAt: "2026-11-30T08:00:00Z",
      answers: s.answers,
    });
    db.evidence[`${orgId}/${s.key}`] = s.evidence;
    db.findings[`${orgId}/${s.key}`] = s.findings;
  }
  return db;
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
    async listSites(orgId, onlyIds) {
      return load().sites.filter((s) => s.orgId === orgId && (!onlyIds || onlyIds.includes(s.id)));
    },
    async getSite({ orgId, siteId }) {
      return load().sites.find((s) => s.orgId === orgId && s.id === siteId) ?? null;
    },
    async latestAssessment({ orgId, siteId }) {
      const list = load().assessments.filter((a) => a.orgId === orgId && a.siteId === siteId);
      return list.sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] ?? null;
    },
    async createAssessment({ orgId, siteId }, segment, assessorId) {
      const db = load();
      const a: Assessment = { ...emptyAssessment(orgId, siteId, segment, assessorId), id: `as-${siteId}-${Date.now()}` };
      db.assessments.push(a);
      save(db);
      return a;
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
