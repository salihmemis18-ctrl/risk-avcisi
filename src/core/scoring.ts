// Risk Avcısı puanlama motoru.
// Saf fonksiyonlar: aynı girdi her zaman aynı sonucu verir; sunucuda ve cihazda aynı çalışır.

import { AREA_BY_ID, areasFor, itemFor, itemsFor, ITEM_BY_ID } from "./checklist";
import { variant } from "./variants";
import { FINDING_TEXT } from "./findings-text";
import type {
  AnswerStatus,
  AreaId,
  Assessment,
  CertificateLevel,
  Finding,
  FindingRecord,
  RiskLevel,
  SiteEvidence,
} from "./types";

export const POINTS: Record<Exclude<AnswerStatus, "kapsam_disi" | "kontrol_edilemedi">, number> = {
  uygun: 2,
  kismen: 1,
  uygun_degil: 0,
};

/** Olasılık × Şiddet → seviye ve kapanış süresi. */
export function riskLevel(score: number): { level: RiskLevel; dueDays: number | null } {
  if (score >= 15) return { level: "kritik", dueDays: 7 };
  if (score >= 10) return { level: "yuksek", dueDays: 30 };
  if (score >= 5) return { level: "orta", dueDays: 90 };
  return { level: "dusuk", dueDays: null };
}

export const LEVEL_LABEL: Record<RiskLevel, string> = {
  kritik: "Kritik",
  yuksek: "Yüksek",
  orta: "Orta",
  dusuk: "Düşük",
};

export interface AreaScore {
  area: AreaId;
  score: number | null; // 0–100; değerlendirilen madde yoksa null
  answered: number;
  total: number;
}

export function areaScores(a: Assessment): AreaScore[] {
  const items = itemsFor(a.segment);
  return areasFor(a.segment).map((area) => {
    const inArea = items.filter((i) => i.area === area.id);
    let got = 0;
    let max = 0;
    let answered = 0;
    for (const item of inArea) {
      const ans = a.answers[item.id];
      if (!ans || ans.status === "kontrol_edilemedi") continue;
      answered++;
      if (ans.status === "kapsam_disi") continue;
      got += POINTS[ans.status];
      max += 2;
    }
    return {
      area: area.id,
      score: max === 0 ? null : Math.round((got / max) * 100),
      answered,
      total: inArea.length,
    };
  });
}

/** Ağırlıklı genel puan (0–100). Puanı olmayan alanlar hesaba girmez. */
export function overallScore(scores: AreaScore[]): number | null {
  let sum = 0;
  let w = 0;
  for (const s of scores) {
    if (s.score === null) continue;
    const weight = AREA_BY_ID[s.area].weight;
    sum += s.score * weight;
    w += weight;
  }
  return w === 0 ? null : Math.round(sum / w);
}

export function progress(a: Assessment): { answered: number; total: number } {
  const items = itemsFor(a.segment);
  // "Kontrol edilemedi" cevaplanmış sayılmaz: tarama o madde bakılana kadar tamamlanmış olmaz.
  return { answered: items.filter((i) => a.answers[i.id] && a.answers[i.id].status !== "kontrol_edilemedi").length, total: items.length };
}

/** "Uygun değil" ve "Kısmen" cevaplardan bulgu üretir; takip kayıtlarını üstüne işler. */
export function deriveFindings(a: Assessment, records: Record<string, FindingRecord> = {}): Finding[] {
  const out: Finding[] = [];
  for (const ans of Object.values(a.answers)) {
    if (ans.status !== "uygun_degil" && ans.status !== "kismen") continue;
    const item = ITEM_BY_ID[ans.itemId];
    if (!item) continue;
    const l = ans.likelihood ?? item.defaultLikelihood;
    // "Kısmen" bulgularda olasılık bir kademe düşer.
    const likelihood = ans.status === "kismen" ? Math.max(1, l - 1) : l;
    const severity = ans.severity ?? item.defaultSeverity;
    const score = likelihood * severity;
    const { level, dueDays } = riskLevel(score);
    const opened = new Date(ans.answeredAt);
    const due = dueDays === null ? null : new Date(opened.getTime() + dueDays * 86_400_000);
    const record = records[item.id];
    out.push({
      id: `${a.id}:${item.id}`,
      itemId: item.id,
      area: item.area,
      title: variant(item.id, a.segment)?.finding ?? FINDING_TEXT[item.id] ?? item.question,
      question: itemFor(item.id, a.segment)?.question ?? item.question,
      record,
      ...(ans.zone ? { zone: ans.zone } : {}),
      ...(ans.note ? { note: ans.note } : {}),
      owner: record?.owner,
      closedAt: record?.closedAt,
      level,
      score,
      dueDays,
      openedAt: ans.answeredAt,
      dueAt: due ? due.toISOString() : null,
      state: record?.state ?? "acik",
    });
  }
  return out.sort((x, y) => y.score - x.score);
}

const YEAR_MS = 365 * 86_400_000;

export interface CertificateResult {
  level: CertificateLevel;
  /** Bir üst seviye için eksikler, kullanıcıya gösterilir. */
  missing: string[];
}

/**
 * Belge seviyesi.
 * Kural: açık kritik bulgu varken hiçbir belge verilmez.
 */
export function certificate(
  overall: number | null,
  scores: AreaScore[],
  findings: Finding[],
  evidence: SiteEvidence,
  now: Date = new Date(),
  prog?: { answered: number; total: number },
): CertificateResult {
  const openCritical = findings.filter((f) => f.level === "kritik" && f.state !== "kapandi").length;
  const openHigh = findings.filter((f) => f.level === "yuksek" && f.state !== "kapandi").length;
  const complete = !prog || prog.answered >= prog.total;
  const drillOk =
    !!evidence.lastDrillAt && now.getTime() - new Date(evidence.lastDrillAt).getTime() <= YEAR_MS;
  const nabizOk = !!evidence.nabizTestedAt;
  const minArea = Math.min(...scores.filter((s) => s.score !== null).map((s) => s.score as number));
  const o = overall ?? 0;

  // Eksik taramaya seviye verilmez; yüksek ortalama hayati bir eksiği gizleyemez.
  const temel = complete && o >= 60 && openCritical === 0;
  const ileri = temel && o >= 75 && drillOk && openHigh === 0;
  const ornek = ileri && o >= 90 && minArea >= 70 && nabizOk;

  const level: CertificateLevel = ornek ? "ornek" : ileri ? "ileri" : temel ? "temel" : "yok";

  const missing: string[] = [];
  if (!complete && prog) missing.push(`Saha taraması tamamlanmalı (${prog.answered}/${prog.total} madde)`);
  if (openCritical > 0) missing.push(`${openCritical} açık kritik bulgu kapatılmalı`);
  const target = level === "yok" ? 60 : level === "temel" ? 75 : level === "ileri" ? 90 : null;
  if (target !== null && o < target) missing.push(`Genel puan ${target} olmalı (şu an ${o})`);
  if ((level === "temel" || (level === "yok" && o >= 75)) && !drillOk)
    missing.push("Son 12 ayda tatbikat kaydı gerekli");
  if ((level === "temel" || level === "yok") && openHigh > 0)
    missing.push(`${openHigh} açık yüksek bulgu kapatılmalı (İleri ve Örnek için)`);
  if (level === "ileri") {
    if (minArea < 70) missing.push("Hiçbir alan 70'in altında olmamalı");
    if (!nabizOk) missing.push("Nabız yoklaması test edilmeli");
  }
  return { level, missing };
}

/** Hazırlık seviyesi resmî bir belge ya da sertifika değildir. */
export const CERT_NOTE = "Hazırlık seviyesi Risk Avcısı değerlendirmesidir; resmî belge, AFAD onayı veya akredite sertifika değildir.";

export const CERT_LABEL: Record<CertificateLevel, string> = {
  yok: "Henüz yok",
  temel: "Temel",
  ileri: "İleri",
  ornek: "Örnek",
};

/** Kritik bulgular kapatıldığında ikinci bir kişinin onayına gider. */
export const NEEDS_VERIFY: RiskLevel[] = ["kritik"];

export const COST_LABEL: Record<import("./types").CostBand, string> = {
  dusuk: "Düşük (5.000 TL altı)",
  orta: "Orta (5.000–50.000 TL)",
  yuksek: "Yüksek (50.000 TL üstü)",
};

/** Son tarihi geçmiş ve kapanmamış mı? */
export function isOverdue(f: Finding, now = new Date()): boolean {
  return f.state !== "kapandi" && !!f.dueAt && new Date(f.dueAt).getTime() < now.getTime();
}

/**
 * Bir bulguyu kapatmak için gereken kayıt. Kanıt notu zorunludur;
 * kanıtsız kapanış rapora "kapandı" diye geçmez.
 */
export function closeRecord(
  prev: FindingRecord | undefined,
  by: string,
  evidenceNote: string,
  evidencePhoto?: string,
  now = new Date(),
  opts: { byUid?: string; level?: RiskLevel } = {},
): FindingRecord {
  const note = evidenceNote.trim();
  if (note.length < 10) throw new Error("Kapanış için en az bir cümlelik kanıt notu gerekli.");
  const verify = !!opts.level && NEEDS_VERIFY.includes(opts.level);
  const rest = { ...prev };
  delete rest.returnNote;
  delete rest.verifiedAt;
  delete rest.verifiedBy;
  delete rest.verifiedByUid;
  return {
    ...rest,
    state: verify ? "dogrulama" : "kapandi",
    closedAt: now.toISOString(),
    closedBy: by,
    ...(opts.byUid ? { closedByUid: opts.byUid } : {}),
    evidenceNote: note,
    ...(evidencePhoto ? { evidencePhoto } : {}),
  };
}

/** İkinci kişi onayı: kapatan kişi kendi kapattığını onaylayamaz. */
export function verifyRecord(prev: FindingRecord, by: string, byUid: string, now = new Date()): FindingRecord {
  if (prev.state !== "dogrulama") throw new Error("Bu bulgu onay beklemiyor.");
  if (prev.closedByUid && prev.closedByUid === byUid) throw new Error("Kendi kapattığın bulguyu onaylayamazsın; başka bir yetkili onaylamalı.");
  return { ...prev, state: "kapandi", verifiedAt: now.toISOString(), verifiedBy: by, verifiedByUid: byUid };
}

/** Doğrulayan yetersiz bulursa bulgu "devam ediyor"a döner, kanıt notu korunur. */
export function returnRecord(prev: FindingRecord, reason: string): FindingRecord {
  const r = reason.trim();
  if (r.length < 5) throw new Error("Neden yetersiz olduğunu kısaca yaz.");
  return { ...prev, state: "devam", returnNote: r };
}

/** Paneller için tek çağrıda özet. */
export function summarize(
  a: Assessment,
  evidence: SiteEvidence,
  now = new Date(),
  records: Record<string, FindingRecord> = {},
) {
  const scores = areaScores(a);
  const overall = overallScore(scores);
  const findings = deriveFindings(a, records);
  const prog = progress(a);
  const cert = certificate(overall, scores, findings, evidence, now, prog);
  /** Tarama bitmeden puan "ön puan"dır. */
  const provisional = prog.answered < prog.total;
  return { scores, overall, findings, cert, progress: prog, provisional };
}
