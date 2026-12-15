// Yapay zekâya gönderilecek kurum özeti. Kişisel veri içermez: kişi adı yalnızca "sorumlu" alanında, kurum kullanıcısının girdiği haliyle geçer.

import { areaName } from "./checklist";
import { CERT_LABEL, LEVEL_LABEL } from "./scoring";
import { analyzeChains } from "./siper";
import { optimize, runScenario, scenariosFor, type ScenarioResult } from "./scenarios";
import { pgaClass } from "./hazards";
import type { Assessment, Finding, SegmentId, Site, SiteEvidence } from "./types";

const SEG: Record<SegmentId, string> = { okul: "Okul", kurum: "Şirket / kurum", kobi: "Küçük işletme", ev: "Ev / aile" };

export interface ContextInput {
  orgName: string;
  segment: SegmentId;
  site: Site;
  assessment: Assessment;
  evidence: SiteEvidence;
  findings: Finding[];
  overall: number | null;
  cert: keyof typeof CERT_LABEL;
  progress: { answered: number; total: number };
  scores: { area: string; score: number | null }[];
}

export function buildContext(x: ContextInput): string {
  const open = x.findings.filter((f) => f.state !== "kapandi");
  const answered = new Set(Object.values(x.assessment.answers).filter((a) => a.status !== "kontrol_edilemedi").map((a) => a.itemId));
  const chains = analyzeChains(x.segment, x.findings, answered);
  const scen = scenariosFor(x.segment).map((s) => runScenario(s, x.segment, x.assessment, x.findings));
  const opt = optimize(x.assessment, x.findings, 15);
  const L: string[] = [];
  L.push(`Kurum: ${x.orgName} (${SEG[x.segment]}) · Yer: ${x.site.name}${x.site.district ? `, ${x.site.district}` : ""}${x.site.province ? `/${x.site.province}` : ""}${x.site.headcount ? ` · ${x.site.headcount} kişi` : ""}`);
  L.push(`Genel puan: ${x.overall ?? "yok"}/100 · Hazırlık seviyesi: ${CERT_LABEL[x.cert]} · Tarama: ${x.progress.answered}/${x.progress.total} soru${x.progress.answered < x.progress.total ? " (tamamlanmadı, ön puan)" : ""}`);
  L.push(`Son tatbikat: ${x.evidence.lastDrillAt?.slice(0, 10) ?? "kayıt yok"} · Nabız yoklama denemesi: ${x.evidence.nabizTestedAt?.slice(0, 10) ?? "yapılmadı"}`);
  if (x.site.hazards?.pga475 !== undefined) L.push(`Konumun deprem tehlikesi (AFAD TDTH): ${pgaClass(x.site.hazards.pga475).label}, PGA ${x.site.hazards.pga475} g`);
  if (x.site.building) L.push(`Bina modeli: ${x.site.building.blocks.map((b) => (b.floors.length > 1 ? `${b.name} (${b.floors.length} kat)` : b.name)).join(", ")}`);
  L.push("");
  L.push("ALAN PUANLARI (0-100):");
  for (const s of x.scores) L.push(`- ${areaName(s.area as never, x.segment)}: ${s.score ?? "taranmadı"}`);
  L.push("");
  L.push(`AÇIK BULGULAR (${open.length}):`);
  for (const f of open.slice(0, 45)) {
    L.push(`- [${LEVEL_LABEL[f.level]}] ${f.title}${f.zone ? ` · yer: ${f.zone}` : ""} · durum: ${f.state === "devam" ? "üzerinde çalışılıyor" : f.state === "dogrulama" ? "onay bekliyor" : "açık"}${f.owner ? ` · sorumlu: ${f.owner}` : " · sorumlu yok"}${f.dueAt ? ` · son tarih ${f.dueAt.slice(0, 10)}` : ""}${f.record?.cost ? ` · maliyet ${f.record.cost}` : ""}${f.note ? ` · not: ${f.note.slice(0, 120)}` : ""}`);
  }
  const closed = x.findings.length - open.length;
  if (closed) L.push(`(Kapatılmış bulgu: ${closed})`);
  L.push("");
  L.push(`RİSK ZİNCİRLERİ (birlikte büyük tehlike oluşturan eksikler, ${chains.length} açık):`);
  for (const c of chains) L.push(`- ${c.level === "kritik" ? "KRİTİK" : "YÜKSEK"}: ${c.def.name} — ${c.def.effect} Halkalar: ${c.weak.map((f) => f.title).join("; ")}${c.hotZones.length ? ` · aynı yerde: ${c.hotZones.join(", ")}` : ""}`);
  L.push("");
  L.push("SENARYO HAZIRLIĞI:");
  for (const r of scen) L.push(`- ${r.scenario.name}: ${r.readiness === null ? "taranmadı" : `%${r.readiness}`}${r.breakAt !== null ? ` · kopuk adım: ${r.steps[r.breakAt].step.name}` : ""}`);
  L.push("");
  L.push("ÖNERİLEN İŞ SIRASI (puanı en çok artıran):");
  opt.steps.slice(0, 6).forEach((s, i) => L.push(`${i + 1}. ${s.finding.title} (+${s.gain} puan → ${s.scoreAfter})`));
  return L.join("\n");
}

export function scenarioText(r: ScenarioResult): string {
  const L = [`Senaryo: ${r.scenario.name} — ${r.scenario.intro}`, `Hazırlık: ${r.readiness === null ? "taranmadı" : `%${r.readiness}`}`];
  for (const s of r.steps) {
    L.push(`Adım "${s.step.name}" (${s.step.goal}) → ${s.state === "saglam" ? "SAĞLAM" : s.state === "zayif" ? "ZAYIF" : s.state === "kirik" ? "KOPUK" : "TARANMADI"}`);
    for (const l of s.links) if (l.finding && l.state !== "saglam") L.push(`   eksik: ${l.finding.title}${l.finding.zone ? ` (${l.finding.zone})` : ""}`);
  }
  return L.join("\n");
}
