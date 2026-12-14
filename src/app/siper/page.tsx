"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { itemFor } from "@/core/checklist";
import { COST_LABEL, LEVEL_LABEL } from "@/core/scoring";
import { analyzeChains, breakPlan, CHAINS, type ActiveChain } from "@/core/siper";
import { TERMS } from "@/core/terms";
import Shell from "@/components/Shell";
import { EmptyOrg, Redirect } from "@/components/EmptyOrg";
import { visibleSites } from "@/data/firebase-repo";
import { allowed, useAuth } from "@/components/AuthProvider";
import { useSelectedSite } from "@/components/session";
import { useOrgData, type SiteRow } from "@/components/useOrgData";
import styles from "./siper.module.css";
import { PageHelp } from "@/components/Guide";

export default function SiperPage() {
  const { membership } = useAuth();
  const { org, rows, error, loaded } = useOrgData(membership?.orgId, membership ? visibleSites(membership) : undefined);
  const [selected, setSelected] = useSelectedSite();

  return (
    <Shell active="siper">
      {(m) => {
        if (!allowed(m, "finding.view")) return <Redirect to="/profil" />;
        if (error) return <p className="signal">{error}</p>;
        if (loaded && rows.length === 0) return <EmptyOrg m={m} />;
        const row = rows.find((r) => r.site.id === selected) ?? rows[0];
        if (!org || !row) return <p className="muted">Yükleniyor…</p>;
        return (
          <>
            <header className={styles.head}>
              <span className="label">SİPER analizi · {org.name}</span>
              <h1>Risk zincirleri</h1>
              <p className={styles.lead}>
                Bazı eksikler tek başına idare edilebilir, ama bir araya gelince büyük bir tehlikeye dönüşür. SİPER bulgularınızı
                birlikte okur, hangi zincirlerin oluştuğunu ve en az işle hangi sırayla kırılacağını gösterir.
              </p>
              {rows.length > 1 && (
                <div className={styles.sites} role="tablist" aria-label={TERMS[m.segment].Sites}>
                  {rows.map((r) => (
                    <button
                      key={r.site.id}
                      type="button"
                      role="tab"
                      aria-selected={r.site.id === row.site.id}
                      className={`btn ${r.site.id === row.site.id ? "btn-ink" : ""}`}
                      onClick={() => setSelected(r.site.id)}
                    >
                      {r.site.name}
                    </button>
                  ))}
                </div>
              )}
            </header>
            <PageHelp id="siper">
              <p>Bazı eksikler tek başına küçüktür, birlikte büyük tehlike olur. Örneğin acil çıkış kilitli <b>ve</b> acil aydınlatma yanmıyorsa, yangında insanlar karanlıkta kapalı bir kapıya koşar.</p>
              <p>Bu sayfa bu tür birleşimleri bulur ve size <b>en az işle hangi sırayla</b> düzeltmeniz gerektiğini söyler. Kırmızı daireler zayıf halkalar, yeşiller sağlam olanlar.</p>
            </PageHelp>
            <SiteChains row={row} segment={m.segment} />
          </>
        );
      }}
    </Shell>
  );
}

function SiteChains({ row, segment }: { row: SiteRow; segment: import("@/core/types").SegmentId }) {
  const chains = useMemo(() => {
    const answered = new Set(
      Object.values(row.assessment.answers).filter((a) => a.status !== "kontrol_edilemedi").map((a) => a.itemId),
    );
    return analyzeChains(segment, row.s.findings, answered);
  }, [row, segment]);
  const plan = useMemo(() => breakPlan(chains), [chains]);
  const possible = CHAINS.filter((c) => !c.segments || c.segments.includes(segment)).length;
  const critical = chains.filter((c) => c.level === "kritik").length;

  if (chains.length === 0)
    return (
      <section className={styles.clear}>
        <strong>Açık risk zinciri yok.</strong>
        <p className="muted">
          {possible} zincir kontrol edildi. Eksikleriniz birbirini büyütmüyor; Eylemler&apos;deki bulguları tek tek kapatmaya devam edin.
          Tarama tamamlanmadıysa yeni cevaplarla tablo değişebilir.
        </p>
      </section>
    );

  return (
    <>
      <section className={styles.kpis}>
        <div><span className="label">Açık zincir</span><strong className="m">{chains.length}<small> / {possible}</small></strong></div>
        <div><span className="label">Kritik zincir</span><strong className={`m ${critical ? "signal" : ""}`}>{critical}</strong></div>
        <div><span className="label">Hepsini kırmak için</span><strong className="m">{plan.length}<small> iş</small></strong></div>
      </section>

      <section className="section">
        <h2 className={styles.h2}>En az işle zincirleri kırma sırası</h2>
        <p className="muted" style={{ marginTop: -4 }}>
          Açık bulguların hepsini değil, şu {plan.length} işi bu sırayla yaparsanız açık zincirlerin tamamı kırılır.
          Önce birden çok zinciri birden kıran ve maliyeti düşük işler gelir.
        </p>
        <ol className={styles.plan}>
          {plan.map((p, i) => (
            <li key={p.finding.itemId}>
              <span className={styles.step}>{i + 1}</span>
              <div>
                <strong>{p.finding.title}</strong>
                <span className="muted">
                  <span className={`sev ${p.finding.level}`} />{LEVEL_LABEL[p.finding.level]}
                  {p.finding.zone ? ` · ${p.finding.zone}` : ""}
                  {p.finding.record?.cost ? ` · maliyet: ${COST_LABEL[p.finding.record.cost]}` : ""}
                  {p.finding.owner ? ` · sorumlu: ${p.finding.owner}` : ""}
                </span>
                <span className={styles.effect}>
                  {p.breaks.length > 0 && <>Kırar: {p.breaks.map((c) => c.name).join(", ")}</>}
                  {p.breaks.length > 0 && p.weakens.length > 0 && " · "}
                  {p.weakens.length > 0 && <>Zayıflatır: {p.weakens.map((c) => c.name).join(", ")}</>}
                </span>
              </div>
            </li>
          ))}
        </ol>
        <Link href="/eylemler">Bu işleri Eylemler&apos;de ata →</Link>
      </section>

      <section className="section">
        <h2 className={styles.h2}>Açık zincirler</h2>
        <ul className={styles.chains}>
          {chains.map((c) => <Chain key={c.def.id} c={c} segment={segment} />)}
        </ul>
      </section>

      <p className="muted" style={{ fontSize: 12 }}>
        SİPER zincirleri açık kurallarla hesaplanır: her zincirin hangi bulgulardan oluştuğu yukarıda görünür. Sonuçlar bir uzman
        değerlendirmesinin yerini tutmaz; önceliklendirmeye yardım eder.
      </p>
    </>
  );
}

function Chain({ c, segment }: { c: ActiveChain; segment: import("@/core/types").SegmentId }) {
  const [open, setOpen] = useState(c.level === "kritik");
  return (
    <li className={`${styles.chain} ${c.level === "kritik" ? styles.hot : ""}`}>
      <button type="button" className={styles.chainHead} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className={styles.badge}>{c.level === "kritik" ? "KRİTİK ZİNCİR" : "YÜKSEK ZİNCİR"}</span>
        <strong>{c.def.name}</strong>
        <span className="muted">{c.def.effect}</span>
      </button>
      {open && (
        <div className={styles.chainBody}>
          <p>{c.def.why}</p>
          {c.hotZones.length > 0 && (
            <p className={styles.zoneWarn}>
              Aynı yerde birden çok zayıf halka: <b>{c.hotZones.join(", ")}</b>. Bu yüzden zincir kritik sayıldı.
            </p>
          )}
          <ol className={styles.links}>
            {c.links.map((l) => {
              const item = itemFor(l.itemId, segment);
              return (
                <li key={l.itemId} className={styles[l.state]}>
                  <span className={styles.dot} aria-hidden="true" />
                  <span>
                    {l.state === "zayif" ? l.finding!.title : item?.question}
                    <span className="muted">
                      {" · "}
                      {l.state === "zayif" ? `${LEVEL_LABEL[l.finding!.level]}${l.finding!.zone ? `, ${l.finding!.zone}` : ""}` : l.state === "saglam" ? "sağlam" : "henüz taranmadı"}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
          <p className={styles.fix}>
            <b>Kırmak için:</b>{" "}
            {c.toBreak === 1 ? "şu bulguyu kapatmanız yeterli" : `en az ${c.toBreak} bulguyu kapatın, önerilen`}: {c.fix.map((f) => f.title).join("; ")}.
          </p>
        </div>
      )}
    </li>
  );
}
