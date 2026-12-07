// Yönetici özeti: birden çok kampüs/lokasyonun tek bakışta durumu. Saf fonksiyonlar, test edilir.

import type { AreaId, Finding, RiskLevel, Site, SiteEvidence } from "./types";
import { isOverdue, LEVEL_LABEL, type summarize } from "./scoring";

type Summary = ReturnType<typeof summarize>;

export interface PortfolioRow {
  site: Site;
  evidence: SiteEvidence;
  s: Summary;
}

export interface Priority {
  finding: Finding;
  site: Site;
  overdue: boolean;
}

export interface Portfolio {
  sites: number;
  /** Kişi sayısıyla ağırlıklı ortalama puan (kişi sayısı yoksa düz ortalama). */
  avgScore: number | null;
  completion: number; // 0–100
  provisional: boolean;
  openCritical: number;
  openHigh: number;
  overdue: number;
  waitingVerify: number;
  quickWins: number;
  levels: Record<"yok" | "temel" | "ileri" | "ornek", number>;
  /** Puanı en düşükten yükseğe. */
  ranking: PortfolioRow[];
  /** Portföy genelinde en zayıf alanlar. */
  weakest: { area: AreaId; score: number; sites: number }[];
  /** Önce yapılacaklar: kritik → yüksek, geciken önce, düşük maliyet önce. */
  priorities: Priority[];
  /** Son 12 ayda tatbikat yapılmamış yerler. */
  noDrill: Site[];
}

const RANK: Record<RiskLevel, number> = { kritik: 0, yuksek: 1, orta: 2, dusuk: 3 };
const COST_RANK = { dusuk: 0, orta: 1, yuksek: 2 } as const;

export function portfolio(rows: PortfolioRow[], now = new Date()): Portfolio {
  const open = rows.flatMap((r) => r.s.findings.filter((f) => f.state !== "kapandi").map((f) => ({ f, site: r.site })));

  const scored = rows.filter((r) => r.s.overall !== null);
  const weight = (r: PortfolioRow) => (r.site.headcount && r.site.headcount > 0 ? r.site.headcount : 1);
  const wSum = scored.reduce((n, r) => n + weight(r), 0);
  const avgScore = scored.length ? Math.round(scored.reduce((n, r) => n + (r.s.overall ?? 0) * weight(r), 0) / wSum) : null;

  const answered = rows.reduce((n, r) => n + r.s.progress.answered, 0);
  const total = rows.reduce((n, r) => n + r.s.progress.total, 0);

  const levels = { yok: 0, temel: 0, ileri: 0, ornek: 0 };
  rows.forEach((r) => levels[r.s.cert.level]++);

  const areaAcc = new Map<AreaId, { sum: number; n: number }>();
  rows.forEach((r) =>
    r.s.scores.forEach((a) => {
      if (a.score === null) return;
      const x = areaAcc.get(a.area) ?? { sum: 0, n: 0 };
      x.sum += a.score;
      x.n++;
      areaAcc.set(a.area, x);
    }),
  );
  const weakest = [...areaAcc.entries()]
    .map(([area, x]) => ({ area, score: Math.round(x.sum / x.n), sites: x.n }))
    .filter((a) => a.score < 100)
    .sort((a, b) => a.score - b.score)
    .slice(0, 3);

  const priorities = open
    .filter(({ f }) => f.state !== "dogrulama")
    .map(({ f, site }) => ({ finding: f, site, overdue: isOverdue(f, now) }))
    .sort(
      (a, b) =>
        RANK[a.finding.level] - RANK[b.finding.level] ||
        Number(b.overdue) - Number(a.overdue) ||
        (a.finding.record?.cost ? COST_RANK[a.finding.record.cost] : 1.5) - (b.finding.record?.cost ? COST_RANK[b.finding.record.cost] : 1.5) ||
        b.finding.score - a.finding.score,
    )
    .slice(0, 6);

  const yearAgo = now.getTime() - 365 * 864e5;
  const noDrill = rows.filter((r) => !r.evidence.lastDrillAt || new Date(r.evidence.lastDrillAt).getTime() < yearAgo).map((r) => r.site);

  return {
    sites: rows.length,
    avgScore,
    completion: total ? Math.round((answered / total) * 100) : 0,
    provisional: answered < total,
    openCritical: open.filter(({ f }) => f.level === "kritik").length,
    openHigh: open.filter(({ f }) => f.level === "yuksek").length,
    overdue: open.filter(({ f }) => isOverdue(f, now)).length,
    waitingVerify: open.filter(({ f }) => f.state === "dogrulama").length,
    quickWins: open.filter(({ f }) => f.record?.cost === "dusuk" && f.state !== "dogrulama").length,
    levels,
    ranking: [...rows].sort((a, b) => (a.s.overall ?? -1) - (b.s.overall ?? -1)),
    weakest,
    priorities,
    noDrill,
  };
}

/** Tek cümlelik yönetici hükmü. */
export function verdict(p: Portfolio, siteWord: string): string {
  if (p.sites === 0) return "Henüz değerlendirilmiş bir yer yok.";
  const parts: string[] = [];
  if (p.openCritical > 0) {
    const where = new Set(p.priorities.filter((x) => x.finding.level === "kritik").map((x) => x.site.name));
    parts.push(`${p.openCritical} açık kritik bulgu var (${[...where].join(", ")}); bunlar kapanmadan hiçbir ${siteWord} hazırlık seviyesi alamaz.`);
  } else if (p.openHigh > 0) {
    parts.push(`Kritik bulgu yok; ${p.openHigh} yüksek seviyeli bulgu kapanınca üst seviyelerin yolu açılır.`);
  } else {
    parts.push("Açık kritik ya da yüksek bulgu yok.");
  }
  if (p.overdue > 0) parts.push(`${p.overdue} işin süresi geçti.`);
  if (p.provisional) parts.push(`Taramaların %${p.completion}'i tamam; puanlar kesin değil.`);
  if (p.quickWins > 0) parts.push(`${p.quickWins} bulgu düşük maliyetle hemen kapatılabilir.`);
  return parts.join(" ");
}

export const levelWord = (l: RiskLevel) => LEVEL_LABEL[l];

/** Bulguları Excel'in Türkçe ayarlarında doğru açılan CSV'ye çevirir (UTF-8 BOM, noktalı virgül). */
export function findingsCsv(rows: { site: Site; s: Summary }[], areaName: (a: AreaId) => string): string {
  const esc = (v: string | number | undefined | null) => {
    const t = v === undefined || v === null ? "" : String(v);
    return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const STATE = { acik: "Açık", devam: "Devam ediyor", dogrulama: "Onay bekliyor", kapandi: "Kapandı" } as const;
  const COST = { dusuk: "Düşük", orta: "Orta", yuksek: "Yüksek" } as const;
  const head = ["Yer", "Alan", "Bulgu", "Seviye", "Puan (O×Ş)", "Durum", "Sorumlu", "Son tarih", "Tahmini maliyet", "Kapanış notu", "Kapatan", "Onaylayan"];
  const lines = rows.flatMap(({ site, s }) =>
    s.findings.map((f) =>
      [
        site.name,
        areaName(f.area),
        f.title,
        LEVEL_LABEL[f.level],
        f.score,
        STATE[f.state],
        f.owner ?? "",
        f.dueAt ? f.dueAt.slice(0, 10) : "",
        f.record?.cost ? COST[f.record.cost] : "",
        f.record?.evidenceNote ?? "",
        f.record?.closedBy ?? "",
        f.record?.verifiedBy ?? "",
      ]
        .map(esc)
        .join(";"),
    ),
  );
  return "﻿" + [head.join(";"), ...lines].join("\r\n");
}
