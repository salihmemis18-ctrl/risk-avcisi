"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AREA_BY_ID, areaName } from "@/core/checklist";
import { TERMS } from "@/core/terms";
import { CERT_LABEL, CERT_NOTE, isOverdue, LEVEL_LABEL } from "@/core/scoring";
import { getRepo } from "@/data";
import Shell from "@/components/Shell";
import { EmptyOrg, Redirect } from "@/components/EmptyOrg";
import { visibleSites } from "@/data/firebase-repo";
import { allowed, useAuth } from "@/components/AuthProvider";
import { useSelectedSite } from "@/components/session";
import { fmtDate, useOrgData } from "@/components/useOrgData";
import styles from "./panel.module.css";
import HazardCard from "@/components/HazardCard";
import { analyzeChains, breakPlan } from "@/core/siper";
import { NextStep, PageHelp } from "@/components/Guide";

const STATE_LABEL = { acik: "Açık", devam: "Devam ediyor", dogrulama: "Onay bekliyor", kapandi: "Kapandı" } as const;

export default function PanelPage() {
  const { membership, demo } = useAuth();
  const { org, rows, error, loaded, reload } = useOrgData(membership?.orgId, membership ? visibleSites(membership) : undefined);
  const [selected, setSelected] = useSelectedSite();

  async function resetDemo() {
    await getRepo().reset?.();
    await reload();
  }

  return (
    <Shell active="panel" onReset={resetDemo}>
      {(m) => {
        if (!allowed(m, "panel.view")) return <Redirect to={allowed(m, "guardian.view") ? "/nabiz" : "/profil"} />;
        if (error) return <p className="signal">{error}</p>;
        if (loaded && rows.length === 0) return <EmptyOrg m={m} />;
        const row = rows.find((r) => r.site.id === selected) ?? rows[0];
        if (!org || !row) return <p className="muted">Yükleniyor…</p>;
        const { s } = row;
        const t = TERMS[m.segment];
        const open = s.findings.filter((f) => f.state !== "kapandi");
        const critical = open.filter((f) => f.level === "kritik");
        const late = open.filter((f) => isOverdue(f));
        const ref = { orgId: org.id, siteId: row.site.id };
        const answeredSet = new Set(Object.values(row.assessment.answers).filter((a) => a.status !== "kontrol_edilemedi").map((a) => a.itemId));
        const chains = analyzeChains(m.segment, s.findings, answeredSet);

        async function mark(field: "lastDrillAt" | "nabizTestedAt") {
          await getRepo().setEvidence(ref, { ...row!.evidence, [field]: new Date().toISOString() });
          await reload();
        }

        return (
          <>
            <header className={styles.head}>
              <span className="label">{org.name}</span>
              <h1>{row.site.name}</h1>
            </header>

            <NextStep
              m={m}
              input={{ segment: m.segment, answered: s.progress.answered, total: s.progress.total, findings: s.findings, activeChains: chains.length, evidence: row.evidence }}
            />
            <PageHelp id="panel">
              <p>Burası özet ekran. Yukarıdaki <b>“Şimdi ne yapmalıyım?”</b> kartı her zaman sıradaki adımı gösterir; sadece onu takip etseniz yeter.</p>
              <ul>
                <li><b>Genel puan:</b> 100 üzerinden ne kadar hazır olduğunuz. Tarama bitmeden “ön puan” yazar.</li>
                <li><b>Açık kritik:</b> 7 gün içinde düzeltilmesi gereken ciddi eksikler. Sıfır olmalı.</li>
                <li><b>Geciken eylem:</b> son tarihi geçmiş işler.</li>
                <li><b>Hazırlık seviyesi:</b> Temel, İleri, Örnek. Altında bir üst seviye için ne gerektiği yazar.</li>
              </ul>
            </PageHelp>

            <section className={styles.kpis}>
              <div><span className="label">{s.provisional ? "Ön puan" : "Genel puan"}</span><strong className="m">{s.overall ?? "—"}</strong>{s.provisional && <span className="muted" style={{ fontSize: 12 }}>Tarama %{Math.round((s.progress.answered / s.progress.total) * 100)} · kesin değil</span>}</div>
              <div><span className="label">Açık kritik</span><strong className={`m ${critical.length ? "signal" : ""}`}>{critical.length}</strong></div>
              <div><span className="label">Geciken eylem</span><strong className={`m ${late.length ? "signal" : ""}`}>{late.length}</strong></div>
              <div><span className="label">Hazırlık seviyesi</span><strong>{CERT_LABEL[s.cert.level]}</strong></div>
            </section>

            <HazardCard site={row.site} orgId={org.id} canEdit={allowed(m, "org.manage") && !demo} onSaved={reload} compact />

            <section className="section">
              <h2 className={styles.h2}>{t.Sites}</h2>
              <div className={styles.scroll}>
                <table>
                  <thead><tr><th>{t.Site}</th><th>Puan</th><th>Açık kritik</th><th>Açık bulgu</th><th>Seviye</th><th>Tarama</th></tr></thead>
                  <tbody>
                    {rows.map((r) => {
                      const o = r.s.findings.filter((f) => f.state !== "kapandi");
                      const k = o.filter((f) => f.level === "kritik").length;
                      return (
                        <tr key={r.site.id} className={r.site.id === row.site.id ? "active" : undefined}>
                          <td><button type="button" className="linklike" onClick={() => setSelected(r.site.id)}>{r.site.name}</button></td>
                          <td className="m">{r.s.overall ?? "—"}{r.s.provisional && r.s.overall !== null ? <span className="muted"> ön</span> : null}</td>
                          <td className={`m ${k ? "signal" : ""}`}>{k}</td>
                          <td className="m">{o.length}</td>
                          <td>{CERT_LABEL[r.s.cert.level]}</td>
                          <td className="m">{Math.round((r.s.progress.answered / r.s.progress.total) * 100)}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <div className={styles.split}>
              <section className="section">
                <h2 className={styles.h2}>Alan puanları</h2>
                <ul className={styles.areas}>
                  {s.scores.map((a) => (
                    <li key={a.area}>
                      <span>{String(AREA_BY_ID[a.area].no).padStart(2, "0")} {areaName(a.area, m.segment)}</span>
                      <span className="m">{a.score ?? "—"}</span>
                      <div className={`bar ${a.score !== null && a.score < 75 ? "low" : ""}`}><div style={{ width: `${a.score ?? 0}%` }} /></div>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="section">
                <h2 className={styles.h2}>Hazırlık seviyesi</h2>
                <p className={styles.cert}>
                  <strong>{CERT_LABEL[s.cert.level]}</strong>
                  {s.cert.missing.length > 0 && <span className="muted"> · bir üst seviye için:</span>}
                </p>
                <ul className={styles.missing}>
                  {s.cert.missing.map((m) => <li key={m}>{m}</li>)}
                  {s.cert.missing.length === 0 && <li>En üst seviyedesiniz.</li>}
                </ul>
                <p className="muted" style={{ fontSize: 12, margin: "8px 0 0" }}>{CERT_NOTE}</p>
                <div className={styles.evidence}>
                  <div className="row"><span>Son tatbikat</span><span className="m">{fmtDate(row.evidence.lastDrillAt)}</span></div>
                  <div className="row"><span>Nabız testi</span><span className="m">{fmtDate(row.evidence.nabizTestedAt)}</span></div>
                  {allowed(m, "evidence.record") && (
                    <div className={styles.evBtns}>
                      <button type="button" className="btn" onClick={() => mark("lastDrillAt")}>Tatbikat kaydet</button>
                      <button type="button" className="btn" onClick={() => mark("nabizTestedAt")}>Nabız testi yapıldı</button>
                    </div>
                  )}
                </div>
              </section>
            </div>

            <section className="section">
              <div className={styles.sectionHead}>
                <h2 className={styles.h2}>Açık bulgular <span className="m muted" style={{ fontSize: 15 }}>{open.length}</span></h2>
                <span style={{ display: "flex", gap: 16 }}>
                  {allowed(m, "report.view") && rows.length > 1 && <Link href="/ozet">Yönetici özeti →</Link>}
                  <Link href="/eylemler">Eylemlere git →</Link>
                </span>
              </div>
              <NewReports m={m} />
              {(() => {
                const ch = chains;
                if (!ch.length) return null;
                const plan = breakPlan(ch);
                return (
                  <p className={styles.quick}>
                    <span>
                      <b className="m">{ch.length}</b> risk zinciri açık{ch[0].level === "kritik" ? `, en tehlikelisi: ${ch[0].def.name.toLocaleLowerCase("tr")}` : ""}.
                      {" "}<b className="m">{plan.length}</b> işle hepsi kırılır. <Link href="/siper#analiz">SİPER analizine git →</Link>
                    </span>
                  </p>
                );
              })()}
              {(() => {
                const waiting = open.filter((f) => f.state === "dogrulama").length;
                const quick = open.filter((f) => f.record?.cost === "dusuk" && f.state !== "dogrulama").length;
                if (!waiting && !quick) return null;
                return (
                  <p className={styles.quick}>
                    {waiting > 0 && <span><b className="m">{waiting}</b> kritik bulgu kapatıldı, onay bekliyor.</span>}
                    {quick > 0 && <span><b className="m">{quick}</b> açık bulgu düşük maliyetle (5.000 TL altı) kapatılabilir. Önce bunlarla başlayın.</span>}
                  </p>
                );
              })()}
              <div className={styles.scroll}>
                <table>
                  <thead><tr><th>Seviye</th><th>Bulgu</th><th>Durum</th><th>Sorumlu</th><th>Son tarih</th></tr></thead>
                  <tbody>
                    {open.slice(0, 8).map((f) => (
                      <tr key={f.id}>
                        <td style={{ whiteSpace: "nowrap" }}><span className={`sev ${f.level}`} />{LEVEL_LABEL[f.level]}</td>
                        <td style={{ minWidth: 240 }}>{f.title}<div className="muted" style={{ fontSize: 13 }}>{areaName(f.area, m.segment)}</div></td>
                        <td>{STATE_LABEL[f.state]}</td>
                        <td>{f.owner ?? <span className="muted">Atanmadı</span>}</td>
                        <td className={`m ${isOverdue(f) ? "signal" : ""}`} style={{ whiteSpace: "nowrap" }}>
                          {fmtDate(f.dueAt)}{isOverdue(f) ? " · gecikti" : ""}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {open.length > 8 && <p className="muted">ve {open.length - 8} bulgu daha · tamamı Eylemler'de</p>}
              {open.length === 0 && <p className="muted">Açık bulgu yok.</p>}
            </section>
          </>
        );
      }}
    </Shell>
  );
}

/** Değerlendirilmeyi bekleyen "Bir risk gördüm" bildirimleri. */
function NewReports({ m }: { m: import("@/data/firebase-repo").Membership }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!allowed(m, "risk.triage")) return;
    void import("@/data/reports").then(({ listReports }) =>
      listReports(m.orgId, m.role === "org_admin" ? undefined : m.siteIds)
        .then((l) => setN(l.filter((r) => r.state === "yeni").length))
        .catch(() => undefined),
    );
  }, [m]);
  if (!n) return null;
  return (
    <p className={styles.quick}>
      <span><b className="m">{n}</b> yeni risk bildirimi değerlendirilmeyi bekliyor. <Link href="/bildir">Bildirimlere git →</Link></span>
    </p>
  );
}
