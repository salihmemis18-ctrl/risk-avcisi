"use client";

import { AREA_BY_ID, areaNo, CHECKLIST_VERSION, areaName, itemFor } from "@/core/checklist";
import { CERT_LABEL, CERT_NOTE, isOverdue, LEVEL_LABEL } from "@/core/scoring";
import type { RiskLevel } from "@/core/types";
import { getRepo } from "@/data";
import Shell from "@/components/Shell";
import { EmptyOrg, Redirect } from "@/components/EmptyOrg";
import { visibleSites } from "@/data/firebase-repo";
import { allowed, useAuth } from "@/components/AuthProvider";
import { useSelectedSite } from "@/components/session";
import { fmtDate, fmtDateLong, useOrgData } from "@/components/useOrgData";
import styles from "./rapor.module.css";
import { TERMS } from "@/core/terms";
import { Levels } from "@/components/HazardCard";
import { PageHelp } from "@/components/Guide";

const LEVELS: RiskLevel[] = ["kritik", "yuksek", "orta", "dusuk"];
const STATE = { acik: "Açık", devam: "Devam", dogrulama: "Onay bekliyor", kapandi: "Kapandı" } as const;

export default function RaporPage() {
  const { membership } = useAuth();
  const { org, rows, error, loaded, reload } = useOrgData(membership?.orgId, membership ? visibleSites(membership) : undefined);
  const [selected, setSelected] = useSelectedSite();

  return (
    <Shell active="rapor" onReset={async () => { await getRepo().reset?.(); await reload(); }}>
      {(m) => {
        if (!allowed(m, "report.view")) return <Redirect to={allowed(m, "guardian.view") ? "/nabiz" : "/profil"} />;
        if (error) return <p className="signal">{error}</p>;
        if (loaded && rows.length === 0) return <EmptyOrg m={m} />;
        const row = rows.find((r) => r.site.id === selected) ?? rows[0];
        if (!org || !row) return <p className="muted">Yükleniyor…</p>;
        const { s, assessment, site } = row;
        const count = (l: RiskLevel, onlyOpen = true) =>
          s.findings.filter((f) => f.level === l && (!onlyOpen || f.state !== "kapandi")).length;
        const weakest = [...s.scores].filter((a) => a.score !== null).sort((a, b) => (a.score! - b.score!)).slice(0, 2);
        const reportNo = `RA-${assessment.startedAt.slice(0, 10).replace(/-/g, "")}-${site.id.slice(0, 3).toUpperCase()}`;
        const complete = s.progress.answered === s.progress.total;

        return (
          <article className={styles.report}>
            <div className={styles.toolbar}>
              <div className={styles.sites} role="group" aria-label={TERMS[m.segment].Site}>
                {rows.map((r) => (
                  <button key={r.site.id} type="button" className="btn" aria-pressed={r.site.id === site.id} onClick={() => setSelected(r.site.id)}>{r.site.name}</button>
                ))}
              </div>
              <button type="button" className="btn btn-ink" onClick={() => window.print()}>Yazdır / PDF</button>
            </div>

            <header className={styles.cover}>
              <div className={styles.brand}>
                <span className="wordmark" style={{ fontSize: 20 }}>risk avcısı<span>.</span></span>
                <span className="m">{reportNo}</span>
              </div>
              <span className="label">Risk değerlendirme raporu</span>
              <h1>{org.name}<br />{site.name}</h1>
              <dl className={styles.facts}>
                <div><dt>Saha taraması</dt><dd>{fmtDateLong(assessment.startedAt)}</dd></div>
                <div><dt>Rapor tarihi</dt><dd>{fmtDateLong(new Date().toISOString())}</dd></div>
                <div><dt>Kapsam</dt><dd>{s.progress.answered}/{s.progress.total} madde{complete ? "" : " · tarama sürüyor"}</dd></div>
                <div><dt>Yöntem</dt><dd>Risk Avcısı kontrol listesi v{CHECKLIST_VERSION}</dd></div>
              </dl>
            </header>
            <PageHelp id="rapor">
              <p>Seçili yerin ayrıntılı değerlendirme raporu: alan puanları, tüm bulgular, kontrol edilemeyen maddeler ve hazırlık seviyesi. Yazdırabilir ya da PDF olarak kaydedebilirsiniz.</p>
            </PageHelp>

            <section className={styles.summary}>
              <div className={styles.score}>
                <span className="label">{s.provisional ? "Ön puan (tarama sürüyor)" : "Genel puan"}</span>
                <strong className="m">{s.overall ?? "—"}</strong>
                <span>/100</span>
              </div>
              <div>
                <span className="label">Hazırlık seviyesi</span>
                <p className={styles.cert}>{CERT_LABEL[s.cert.level]}</p>
                <p className={styles.lede}>
                  {count("kritik") > 0
                    ? `${count("kritik")} kritik bulgu açık. Kritik bulgular 7 gün içinde kapatılmalıdır; açıkken hazırlık seviyesi verilmez.`
                    : "Açık kritik bulgu yok."}{" "}
                  {weakest.length > 0 && `En zayıf alanlar: ${weakest.map((a) => `${areaName(a.area, m.segment)} (${a.score})`).join(" ve ")}.`}
                </p>
              </div>
              <ul className={styles.counts}>
                {LEVELS.map((l) => (
                  <li key={l}><span className={`sev ${l}`} />{LEVEL_LABEL[l]}<span className="m">{count(l)}</span></li>
                ))}
              </ul>
            </section>

            <section className="section">
              <h2>Konumun doğal tehlike profili</h2>
              {site.hazards && (site.hazards.thinkhazard || site.hazards.pga475 !== undefined) ? (
                <Levels hz={site.hazards} />
              ) : (
                <p className="muted">Konum tehlikesi girilmedi. Panelde “Konumu gir” ile eklenebilir.</p>
              )}
            </section>

            <section className="section">
              <h2>Alan puanları</h2>
              <table className={styles.table}>
                <thead><tr><th>Alan</th><th className={styles.num}>Puan</th><th className={styles.barCol}></th><th className={styles.num}>Madde</th></tr></thead>
                <tbody>
                  {s.scores.map((a) => (
                    <tr key={a.area}>
                      <td>{areaNo(a.area, m.segment)} {areaName(a.area, m.segment)}</td>
                      <td className={`m ${styles.num}`}>{a.score ?? "—"}</td>
                      <td className={styles.barCol}><div className={`bar ${a.score !== null && a.score < 75 ? "low" : ""}`}><div style={{ width: `${a.score ?? 0}%` }} /></div></td>
                      <td className={`m ${styles.num}`}>{a.answered}/{a.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="section">
              <h2>Bulgular ve eylemler</h2>
              {s.findings.length === 0 && <p className="muted">Bulgu yok.</p>}
              {s.findings.length > 0 && (
                <table className={styles.table}>
                  <thead><tr><th>No</th><th>Bulgu</th><th>Seviye</th><th className={styles.num}>O×Ş</th><th>Son tarih</th><th>Durum</th></tr></thead>
                  <tbody>
                    {s.findings.map((f, i) => (
                      <tr key={f.id}>
                        <td className="m">{i + 1}</td>
                        <td>
                          {f.title}
                          <div className={styles.sub}>{areaName(f.area, m.segment)}{f.owner ? ` · Sorumlu: ${f.owner}` : ""}</div>
                          {(f.state === "kapandi" || f.state === "dogrulama") && f.record?.evidenceNote && <div className={styles.sub}>Kanıt: {f.record.evidenceNote}{f.record.verifiedBy ? ` · Onaylayan: ${f.record.verifiedBy}` : ""}</div>}
                        </td>
                        <td style={{ whiteSpace: "nowrap" }}><span className={`sev ${f.level}`} />{LEVEL_LABEL[f.level]}</td>
                        <td className={`m ${styles.num}`}>{f.score}</td>
                        <td className={`m ${isOverdue(f) ? "signal" : ""}`} style={{ whiteSpace: "nowrap" }}>{fmtDate(f.dueAt)}</td>
                        <td>{STATE[f.state]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            {s.cert.missing.length > 0 && (
              <section className="section">
                <h2>Bir üst hazırlık seviyesi için</h2>
                <ul className={styles.missing}>{s.cert.missing.map((m) => <li key={m}>{m}</li>)}</ul>
              </section>
            )}

            {(() => {
              const un = Object.values(assessment.answers).filter((a) => a.status === "kontrol_edilemedi" && itemFor(a.itemId, m.segment));
              if (un.length === 0) return null;
              return (
                <section className="section">
                  <h2>Kontrol edilemeyen maddeler <span className="m muted">{un.length}</span></h2>
                  <p className="muted">Bu maddelere sahada bakılamadı. Bakılana kadar tarama tamamlanmış sayılmaz ve puana girmez.</p>
                  <ul className={styles.missing}>
                    {un.map((a) => <li key={a.itemId}><b>{itemFor(a.itemId, m.segment)!.question}</b>{a.note ? ` · Neden: ${a.note}` : ""}</li>)}
                  </ul>
                </section>
              );
            })()}

            <section className={`section ${styles.method}`}>
              <h2>Yöntem ve sınırlar</h2>
              <p>
                Her madde Uygun (2), Kısmen (1) veya Uygun değil (0) olarak puanlanır; kapsam dışı maddeler hesaba girmez. Alan puanları
                ağırlıklandırılarak genel puan bulunur. Her bulgu için olasılık ve şiddet 1–5 arasında değerlendirilir: 15–25 Kritik (7 gün),
                10–14 Yüksek (30 gün), 5–9 Orta (90 gün), 1–4 Düşük.
              </p>
              <p>
                Hazırlık seviyeleri yalnızca tamamlanmış taramada verilir: Temel 60 ve üzeri, açık kritik bulgu yok; İleri 75 ve üzeri, son 12
                ayda tatbikat ve açık yüksek bulgu yok; Örnek 90 ve üzeri, hiçbir alan 70&apos;in altında değil ve Nabız yoklaması test edilmiş.
                Tarama bitmeden gösterilen puan ön puandır. {CERT_NOTE}
              </p>
              <p>
                Bu rapor belirtilen tarihteki saha gözlemine dayanır; resmi denetimlerin, yapı güvenliği incelemesinin veya iş güvenliği
                uzmanı değerlendirmesinin yerine geçmez. Risk Avcısı, değerlendirdiği yerlere ekipman satmaz.
              </p>
            </section>

            <footer className={styles.sign}>
              <div><span className="label">{m.segment === "ev" ? "Taramayı yapan" : "Değerlendirici"}</span><span className={styles.line} /></div>
              <div><span className="label">{m.segment === "ev" ? "Aile yöneticisi" : m.segment === "kobi" ? "İşletme sahibi" : `${TERMS[m.segment].Org} yetkilisi`}</span><span className={styles.line} /></div>
            </footer>
          </article>
        );
      }}
    </Shell>
  );
}
