"use client";

import Link from "next/link";
import Shell from "@/components/Shell";
import { useAuth, allowed } from "@/components/AuthProvider";
import { EmptyOrg, Redirect } from "@/components/EmptyOrg";
import { fmtDate, fmtDateLong, useOrgData } from "@/components/useOrgData";
import { visibleSites } from "@/data/firebase-repo";
import { areaName } from "@/core/checklist";
import { findingsCsv, portfolio, verdict } from "@/core/portfolio";
import { CERT_LABEL, CERT_NOTE, COST_LABEL, LEVEL_LABEL } from "@/core/scoring";
import { TERMS } from "@/core/terms";
import s from "./ozet.module.css";
import { PageHelp } from "@/components/Guide";

export default function OzetPage() {
  const { membership } = useAuth();
  const { org, rows, error, loaded } = useOrgData(membership?.orgId, membership ? visibleSites(membership) : undefined);

  return (
    <Shell active="ozet">
      {(m) => {
        if (!allowed(m, "report.view")) return <Redirect to="/nabiz" />;
        if (error) return <p className="signal">{error}</p>;
        if (!loaded) return <p className="muted">Yükleniyor…</p>;
        if (rows.length === 0) return <EmptyOrg m={m} />;
        const t = TERMS[m.segment];
        const p = portfolio(rows);
        const today = new Date();

        function exportCsv() {
          const csv = findingsCsv(rows, (a) => areaName(a, m.segment));
          const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
          const a = document.createElement("a");
          a.href = url;
          a.download = `${(org?.name ?? "bulgular").replace(/[^\p{L}\p{N} _-]/gu, "")} bulgular ${today.toISOString().slice(0, 10)}.csv`;
          a.click();
          URL.revokeObjectURL(url);
        }

        return (
          <article className={s.page}>
            <header className={s.head}>
              <div>
                <span className="label">{t.summary} · {fmtDateLong(today.toISOString())}</span>
                <h1>{org?.name ?? m.orgName}</h1>
                <p className={s.scope}>{p.sites} {t.site}{rows.some((r) => r.site.headcount) ? ` · ${rows.reduce((n, r) => n + (r.site.headcount ?? 0), 0).toLocaleString("tr-TR")} kişi` : ""}</p>
              </div>
              <div className={`${s.actions} no-print`}>
                <button type="button" className="btn btn-ink" onClick={() => window.print()}>PDF olarak kaydet</button>
                <button type="button" className="btn" onClick={exportCsv}>Bulguları Excel’e aktar</button>
              </div>
            </header>
            <PageHelp id="ozet">
              <p>Tüm {t.sites} için tek sayfalık özet: genel durum, en acil işler, en zayıf alanlar. {m.segment === "ev" ? "Saklamak ya da aileyle paylaşmak" : m.segment === "kobi" ? "Saklamak ya da ortağınıza, sigortacınıza vermek" : "Yönetim kuruluna ya da müdüre vermek"} için <b>PDF</b>, bulgu listesini Excel'de açmak için <b>Excel'e aktar</b> düğmesini kullanın.</p>
            </PageHelp>

            <p className={s.verdict}>{verdict(p, t.site)}</p>

            <section className={s.kpis}>
              <div><span className="label">{p.provisional ? "Ortalama ön puan" : "Ortalama puan"}</span><strong className="m">{p.avgScore ?? "—"}</strong><small>Tarama %{p.completion}</small></div>
              <div className={p.openCritical ? s.bad : ""}><span className="label">Açık kritik</span><strong className="m">{p.openCritical}</strong><small>7 gün içinde kapanmalı</small></div>
              <div><span className="label">Açık yüksek</span><strong className="m">{p.openHigh}</strong><small>30 gün içinde</small></div>
              <div className={p.overdue ? s.bad : ""}><span className="label">Süresi geçen</span><strong className="m">{p.overdue}</strong><small>{p.waitingVerify ? `${p.waitingVerify} onay bekliyor` : "iş"}</small></div>
            </section>

            <section className={s.block}>
              <h2>{p.sites > 1 ? `${t.Sites}, en zayıftan güçlüye` : t.Site}</h2>
              <table className={s.table}>
                <thead>
                  <tr><th>{t.Site}</th><th>Puan</th><th>Seviye</th><th>Kritik</th><th>Yüksek</th><th>Son tatbikat</th></tr>
                </thead>
                <tbody>
                  {p.ranking.map((r) => {
                    const crit = r.s.findings.filter((f) => f.level === "kritik" && f.state !== "kapandi").length;
                    const high = r.s.findings.filter((f) => f.level === "yuksek" && f.state !== "kapandi").length;
                    return (
                      <tr key={r.site.id}>
                        <td><b>{r.site.name}</b>{r.site.district ? <span className={s.sub}>{r.site.district}</span> : null}</td>
                        <td className="m">{r.s.overall ?? "—"}{r.s.provisional && r.s.overall !== null ? <span className={s.sub}>ön</span> : null}</td>
                        <td>{CERT_LABEL[r.s.cert.level]}</td>
                        <td className={`m ${crit ? s.hot : ""}`}>{crit}</td>
                        <td className="m">{high}</td>
                        <td className="m">{fmtDate(r.evidence.lastDrillAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>

            <div className={s.two}>
              <section className={s.block}>
                <h2>Önce bunlar</h2>
                {p.priorities.length === 0 ? (
                  <p className="muted">Açık iş yok.</p>
                ) : (
                  <ol className={s.list}>
                    {p.priorities.map(({ finding: f, site, overdue }) => (
                      <li key={`${site.id}-${f.id}`}>
                        <span className={`${s.lvl} ${s[f.level]}`}>{LEVEL_LABEL[f.level]}</span>
                        <span>
                          <b>{f.title}</b>
                          <span className={s.sub}>
                            {site.name}
                            {f.owner ? ` · ${f.owner}` : " · sorumlu atanmadı"}
                            {f.dueAt ? ` · ${overdue ? "süresi geçti" : `son ${fmtDate(f.dueAt)}`}` : ""}
                            {f.record?.cost ? ` · ${COST_LABEL[f.record.cost].split(" ")[0].toLocaleLowerCase("tr")} maliyet` : ""}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </section>

              <section className={s.block}>
                <h2>En zayıf alanlar</h2>
                {p.weakest.length === 0 ? (
                  <p className="muted">Bütün alanlar tam puan.</p>
                ) : (
                  <ul className={s.bars}>
                    {p.weakest.map((a) => (
                      <li key={a.area}>
                        <span>{areaName(a.area, m.segment)}</span>
                        <span className={s.bar}><i style={{ width: `${a.score}%` }} /></span>
                        <span className="m">{a.score}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <h2 style={{ marginTop: 20 }}>Hazırlık seviyeleri</h2>
                <p className={s.levels}>
                  {(["ornek", "ileri", "temel", "yok"] as const).map((l) => (
                    <span key={l}><b className="m">{p.levels[l]}</b> {CERT_LABEL[l]}</span>
                  ))}
                </p>
                {p.noDrill.length > 0 && (
                  <p className={s.note}>Son 12 ayda tatbikat yapılmayan: {p.noDrill.map((x) => x.name).join(", ")}.</p>
                )}
              </section>
            </div>

            <footer className={s.foot}>
              Puanlar uygun 2, kısmen 1, uygun değil 0 üzerinden; kişi sayısıyla ağırlıklı ortalama. Ayrıntılar her {t.site} için Rapor ekranında.
              {" "}{CERT_NOTE} Risk Avcısı · {fmtDateLong(today.toISOString())}
            </footer>

            <p className="no-print" style={{ margin: 0 }}>
              <Link href="/rapor" className="muted">{t.Site} raporlarına git →</Link>
            </p>
          </article>
        );
      }}
    </Shell>
  );
}
