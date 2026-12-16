"use client";

import dynamic from "next/dynamic";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AREA_BY_ID, areaNo, areaName, itemFor } from "@/core/checklist";
import { CERT_LABEL, COST_LABEL, LEVEL_LABEL } from "@/core/scoring";
import { analyzeChains, breakPlan, CHAINS, type ActiveChain } from "@/core/siper";
import { optimize, runScenario, scenariosFor, COST_UNITS, type ScenarioResult, type LinkState } from "@/core/scenarios";
import { TERMS } from "@/core/terms";
import type { RiskLevel, SegmentId } from "@/core/types";
import Shell from "@/components/Shell";
import { EmptyOrg, Redirect } from "@/components/EmptyOrg";
import { PageHelp } from "@/components/Guide";
import { MiniBuilding, Model } from "@/components/BuildingModel";
import { AiBadge, Assistant, ScenarioStory } from "@/components/SiperAI";
import aiStyles from "@/components/ai.module.css";
import { buildContext, scenarioText } from "@/core/ai-context";
import { visibleSites } from "@/data/firebase-repo";
import { allowed, useAuth } from "@/components/AuthProvider";
import { useSelectedSite } from "@/components/session";
import { useOrgData, type SiteRow } from "@/components/useOrgData";
import styles from "./siper.module.css";

const TABS = [
  { id: "genel", label: "Genel bakış" },
  { id: "asistan", label: "✦ SİPER Asistan" },
  { id: "analiz", label: "Güvenlik analizi" },
  { id: "senaryo", label: "Senaryo laboratuvarı" },
  { id: "tesis", label: "Dijital tesis" },
  { id: "optimizasyon", label: "Önlem optimizasyonu" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const LEVEL_COLOR: Record<RiskLevel, string> = { kritik: "#e0482a", yuksek: "#f08a2c", orta: "#e2c044", dusuk: "#3fb27f" };

export default function SiperPage() {
  const { membership } = useAuth();
  const { org, rows, error, loaded, reload } = useOrgData(membership?.orgId, membership ? visibleSites(membership) : undefined);
  const [selected, setSelected] = useSelectedSite();
  const [tab, setTabState] = useState<Tab>("genel");
  const [askQ, setAskQ] = useState<string | undefined>();

  useEffect(() => {
    const read = () => {
      const h = window.location.hash.slice(1) as Tab;
      if (TABS.some((t) => t.id === h)) { setTabState(h); window.scrollTo({ top: 0 }); }
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const setTab = (t: Tab) => {
    setTabState(t);
    try { history.replaceState(null, "", `#${t}`); } catch { /* yok say */ }
    window.scrollTo({ top: 0 });
  };

  return (
    <Shell active="siper">
      {(m) => {
        if (!allowed(m, "finding.view")) return <Redirect to="/profil" />;
        if (error) return <p className="signal">{error}</p>;
        if (loaded && rows.length === 0) return <EmptyOrg m={m} />;
        const row = rows.find((r) => r.site.id === selected) ?? rows[0];
        if (!org || !row) return <p className="muted">Yükleniyor…</p>;
        const context = buildContext({
          orgName: org.name, segment: m.segment, site: row.site, assessment: row.assessment, evidence: row.evidence,
          findings: row.s.findings, overall: row.s.overall, cert: row.s.cert.level, progress: row.s.progress, scores: row.s.scores,
        });
        return (
          <div className={styles.wrap}>
            <header className={styles.hero}>
              <div className={styles.heroMark} aria-hidden="true">
                <svg viewBox="0 0 48 48" width="44" height="44"><path d="M24 4 41 10v13c0 11-7 18-17 21C14 41 7 34 7 23V10z" fill="none" stroke="currentColor" strokeWidth="2.4" /><circle cx="24" cy="22" r="6" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="M24 10v6M24 28v6M12 22h6M30 22h6" stroke="currentColor" strokeWidth="2.4" /></svg>
              </div>
              <div className={styles.heroText}>
                <span className="label">{org.name} · {row.site.name}</span>
                <h1>SİPER <span>Güvenlik zekâsı ve senaryo modülü</span></h1>
                <p>Tarama verinizi birlikte okur: zayıf halkaları bulur, olay senaryolarını adım adım oynatır ve en az işle en çok iyileşmeyi hesaplar.</p>
              </div>
              {rows.length > 1 && (
                <select className={styles.sitePick} value={row.site.id} onChange={(e) => setSelected(e.target.value)} aria-label={TERMS[m.segment].Site}>
                  {rows.map((r) => <option key={r.site.id} value={r.site.id}>{r.site.name}</option>)}
                </select>
              )}
            </header>

            <nav className={styles.tabs} role="tablist" aria-label="SİPER bölümleri">
              {TABS.map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>
              ))}
            </nav>

            {tab === "genel" && <Overview row={row} segment={m.segment} go={setTab} ask={(q) => { setAskQ(q); setTab("asistan"); }} />}
            {tab === "asistan" && <Assistant key={`${row.site.id}:${askQ ?? ""}`} context={context} initial={askQ} segment={m.segment} />}
            {tab === "analiz" && <Analysis row={row} segment={m.segment} />}
            {tab === "senaryo" && <Lab row={row} segment={m.segment} context={context} />}
            {tab === "tesis" && (
              <>
                <PageHelp id="bina">
                  <p>Eksikler sahada yazılan yere göre bloğa ve kata yerleşir. <b>“Deprem senaryosunu oynat”</b> sarsıntı sırasında ve sonrasında devreye girecek eksikleri sırayla gösterir. Bu bir yapısal analiz değildir.</p>
                </PageHelp>
                <TwinTabs
                  real={<RealTwin key={row.site.id} storeKey={`ra.twin.${org.id}.${row.site.id}`} siteName={row.site.name} canEdit={allowed(m, "org.manage") || allowed(m, "saha.answer")} />}
                  model={<Model key={row.site.id} row={row} segment={m.segment} canEdit={allowed(m, "org.manage")} onSaved={reload} orgId={org.id} />}
                />
              </>
            )}
            {tab === "optimizasyon" && <Optimizer row={row} />}

            <p className={styles.foot}>SİPER sonuçları tarama cevaplarınızdan açık kurallarla hesaplanır; her sayının nereden geldiği ilgili bölümde görünür. Yapısal analiz, tahliye süresi ya da can kaybı tahmini yapmaz ve bir uzman değerlendirmesinin yerini tutmaz.</p>
          </div>
        );
      }}
    </Shell>
  );
}

// ---------------------------------------------------------------- dijital tesis: gerçek konum / bina modeli

const RealTwin = dynamic(() => import("@/components/RealTwin"), { ssr: false, loading: () => <p className="muted">Gerçek konum hazırlanıyor…</p> });

function TwinTabs({ real, model }: { real: React.ReactNode; model: React.ReactNode }) {
  const [v, setV] = useState<"gercek" | "model">(() => {
    try {
      if (!process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY && !process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN) return "model";
      return (window.localStorage.getItem("ra.twin.view") as "gercek" | "model") || "gercek";
    } catch {
      return "gercek";
    }
  });
  const pick = (x: "gercek" | "model") => {
    setV(x);
    try {
      window.localStorage.setItem("ra.twin.view", x);
    } catch {
      /* yok */
    }
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div className={styles.twinSwitch} role="tablist" aria-label="Görünüm">
        <button type="button" role="tab" aria-selected={v === "gercek"} onClick={() => pick("gercek")}>Gerçek konum <small>3B şehir</small></button>
        <button type="button" role="tab" aria-selected={v === "model"} onClick={() => pick("model")}>Bina modeli <small>blok ve katlar</small></button>
      </div>
      {v === "gercek" ? real : model}
    </div>
  );
}

// ---------------------------------------------------------------- yardımcılar

function useAnalysis(row: SiteRow, segment: SegmentId) {
  return useMemo(() => {
    const answered = new Set(Object.values(row.assessment.answers).filter((a) => a.status !== "kontrol_edilemedi").map((a) => a.itemId));
    const chains = analyzeChains(segment, row.s.findings, answered);
    const scen = scenariosFor(segment).map((sc) => runScenario(sc, segment, row.assessment, row.s.findings));
    const open = row.s.findings.filter((f) => f.state !== "kapandi");
    const dist = (["kritik", "yuksek", "orta", "dusuk"] as RiskLevel[]).map((l) => ({ level: l, n: open.filter((f) => f.level === l).length }));
    const opt = optimize(row.assessment, row.s.findings, 15);
    return { chains, scen, open, dist, opt };
  }, [row, segment]);
}

function Ring({ value, size = 120, color = "var(--signal)", label }: { value: number | null; size?: number; color?: string; label?: string }) {
  const r = size / 2 - 9;
  const c = 2 * Math.PI * r;
  const v = value ?? 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${label ?? "Puan"}: ${value ?? "yok"}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--rule-2)" strokeWidth="9" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="48%" textAnchor="middle" dominantBaseline="middle" fontSize={size * 0.27} fontWeight="700" fill="var(--ink)">{value ?? "—"}</text>
      <text x="50%" y="68%" textAnchor="middle" fontSize={size * 0.1} fill="var(--muted-2)">/100</text>
    </svg>
  );
}

function Donut({ dist }: { dist: { level: RiskLevel; n: number }[] }) {
  const total = dist.reduce((s, d) => s + d.n, 0);
  const size = 130, r = 50, c = 2 * Math.PI * r;
  let off = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${total} açık risk`}>
      <circle cx={65} cy={65} r={r} fill="none" stroke="var(--rule-2)" strokeWidth="16" />
      {total > 0 && dist.map((d) => {
        const len = (d.n / total) * c;
        const el = <circle key={d.level} cx={65} cy={65} r={r} fill="none" stroke={LEVEL_COLOR[d.level]} strokeWidth="16" strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-off} transform="rotate(-90 65 65)" />;
        off += len;
        return el;
      })}
      <text x="65" y="62" textAnchor="middle" fontSize="28" fontWeight="700" fill="var(--ink)">{total}</text>
      <text x="65" y="82" textAnchor="middle" fontSize="12" fill="var(--muted-2)">açık risk</text>
    </svg>
  );
}

function ScoreLine({ points, labels }: { points: number[]; labels: string[] }) {
  if (points.length < 2) return <p className="muted">Grafik için en az bir açık eksik gerekir.</p>;
  const w = 320, h = 150, pad = 26;
  const min = Math.max(0, Math.min(...points) - 8), max = Math.min(100, Math.max(...points) + 6);
  const x = (i: number) => pad + (i * (w - pad * 2)) / (points.length - 1);
  const y = (v: number) => h - pad - ((v - min) / Math.max(1, max - min)) * (h - pad * 2);
  const d = points.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={styles.chart} role="img" aria-label={`Puan ${points[0]}'dan ${points[points.length - 1]}'a`}>
      <path d={`${d} L${x(points.length - 1)},${h - pad} L${x(0)},${h - pad} Z`} fill="rgba(63,178,127,0.12)" />
      <path d={d} fill="none" stroke="#3fb27f" strokeWidth="2.5" />
      {points.map((v, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(v)} r="4" fill="var(--paper)" stroke="#3fb27f" strokeWidth="2" />
          <text x={x(i)} y={y(v) - 10} textAnchor="middle" fontSize="11" fill="var(--ink)" fontWeight="600">{v}</text>
          {labels[i] && <text x={x(i)} y={h - 6} textAnchor="middle" fontSize="10" fill="var(--muted-2)">{labels[i]}</text>}
        </g>
      ))}
    </svg>
  );
}

const STATE_LABEL: Record<LinkState, string> = { saglam: "Sağlam", zayif: "Zayıf", kirik: "Kopuk", bilinmiyor: "Taranmadı" };

function pctColor(v: number | null) {
  if (v === null) return "var(--muted)";
  return v >= 75 ? "#3fb27f" : v >= 50 ? "#e2c044" : "#f0713a";
}

function Kpi({ label, value, sub, hot, onClick }: { label: string; value: number; sub?: string; hot?: boolean; onClick?: () => void }) {
  return (
    <button type="button" className={`${styles.kpi} ${hot ? styles.kpiHot : ""}`} onClick={onClick}>
      <span className="label">{label}</span>
      <strong>{value}{sub && <small> {sub}</small>}</strong>
    </button>
  );
}

// ---------------------------------------------------------------- genel bakış

function AskHero({ ask }: { ask: (q: string) => void }) {
  const [q, setQ] = useState("");
  return (
    <section className={`${styles.card} ${aiStyles.glow}`}>
      <form className={aiStyles.hero} onSubmit={(e) => { e.preventDefault(); if (q.trim()) ask(q.trim()); }}>
        <div className={styles.aiOrb} aria-hidden="true"><span /></div>
        <div>
          <b>SİPER Asistan&apos;a sorun <AiBadge /></b>
          <small>“Bu ay ilk ne yapmalıyım?”, “Yangında en zayıf yerimiz neresi?” — kendi tarama verinizle cevaplar, plan ve rapor taslağı yazar.</small>
        </div>
        <div className={aiStyles.heroAsk}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Sorunuzu yazın…" aria-label="SİPER Asistan'a soru" maxLength={500} />
          <button type="submit" className="btn btn-signal" disabled={!q.trim()}>Sor</button>
        </div>
      </form>
    </section>
  );
}

function Overview({ row, segment, go, ask }: { row: SiteRow; segment: SegmentId; go: (t: Tab) => void; ask: (q: string) => void }) {
  const { chains, scen, open, dist, opt } = useAnalysis(row, segment);
  const s = row.s;
  const critical = open.filter((f) => f.level === "kritik").length;
  const broken = scen.filter((x) => x.breakAt !== null).length;
  const topScen = [...scen].sort((a, b) => (a.readiness ?? 101) - (b.readiness ?? 101)).slice(0, 4);
  const top = opt.steps.slice(0, 4);
  const pts = [opt.base ?? 0, ...top.map((x) => x.scoreAfter)];
  const building = !!row.site.building;
  return (
    <>
      <AskHero ask={ask} />
      <section className={styles.kpis}>
        <div className={styles.scoreCard}>
          <span className="label">Genel güvenlik puanı</span>
          <div className={styles.scoreRow}>
            <Ring value={s.overall} size={104} color={s.overall !== null && s.overall >= 70 ? "#3fb27f" : s.overall !== null && s.overall >= 50 ? "#e2c044" : "var(--signal)"} />
            <div>
              <span className={styles.badge}>{CERT_LABEL[s.cert.level]}</span>
              <p className="muted">{s.provisional ? `Ön puan · tarama ${s.progress.answered}/${s.progress.total}` : "Tarama tamamlandı"}</p>
            </div>
          </div>
        </div>
        <Kpi label="Açık risk" value={open.length} onClick={() => go("analiz")} />
        <Kpi label="Kritik risk" value={critical} hot={critical > 0} onClick={() => go("analiz")} />
        <Kpi label="Kopuk senaryo" value={broken} sub={`/ ${scen.length}`} hot={broken > 0} onClick={() => go("senaryo")} />
        <Kpi label="Risk zinciri" value={chains.length} hot={chains.some((c) => c.level === "kritik")} onClick={() => go("analiz")} />
        <Kpi label="Önerilen iyileştirme" value={opt.steps.length} onClick={() => go("optimizasyon")} />
      </section>

      <section className={styles.grid3}>
        <div className={styles.card}>
          <div className={styles.cardHead}><b>Dijital tesis</b><button type="button" onClick={() => go("tesis")}>Aç →</button></div>
          <MiniBuilding row={row} segment={segment} onOpen={() => go("tesis")} />
          <p className={styles.small}>{building ? (segment === "ev" ? "Eksikler odalarına göre renkli." : "Eksikler blok ve katlarına göre renkli.") : "Örnek yerleşim. Dijital tesis bölümünden kendi binanızı tanımlayın."}</p>
        </div>
        <div className={styles.card}>
          <div className={styles.cardHead}><b>Risk dağılımı</b><Link href="/eylemler">Tüm riskler →</Link></div>
          <div className={styles.donutRow}>
            <Donut dist={dist} />
            <ul className={styles.legend}>
              {dist.map((d) => (
                <li key={d.level}><i style={{ background: LEVEL_COLOR[d.level] }} />{LEVEL_LABEL[d.level]}<b>{d.n}</b><span>%{open.length ? Math.round((d.n / open.length) * 100) : 0}</span></li>
              ))}
            </ul>
          </div>
        </div>
        <div className={styles.card}>
          <div className={styles.cardHead}><b>Puan gelişimi</b><button type="button" onClick={() => go("optimizasyon")}>Detay →</button></div>
          <ScoreLine points={pts} labels={["Şimdi", ...top.map((_, i) => `${i + 1}. iş`)]} />
          <p className={styles.small}>Önerilen işler yapılıp sahada yeniden “Uygun” işaretlenince puan böyle değişir.</p>
        </div>
      </section>

      <section className={styles.grid3}>
        <div className={styles.card}>
          <div className={styles.cardHead}><b>Öne çıkan senaryolar</b><button type="button" onClick={() => go("senaryo")}>Tümü →</button></div>
          <ul className={styles.rows}>
            {topScen.map((r) => (
              <li key={r.scenario.id}>
                <button type="button" onClick={() => go("senaryo")}>
                  <span className={styles.icon} aria-hidden="true">{r.scenario.icon}</span>
                  <span className={styles.rowMain}>
                    <b>{r.scenario.name}</b>
                    <small>{r.breakAt !== null ? `Kopuyor: ${r.steps[r.breakAt].step.name}` : "Kopuk adım yok"}</small>
                  </span>
                  <span className={styles.pct} style={{ color: pctColor(r.readiness) }}>{r.readiness === null ? "—" : `%${r.readiness}`}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.card}>
          <div className={styles.cardHead}><b>Önerilen iyileştirmeler</b><button type="button" onClick={() => go("optimizasyon")}>Optimizasyon →</button></div>
          {top.length === 0 ? <p className="muted">Açık eksik yok.</p> : (
            <ul className={styles.rows}>
              {top.map((x) => (
                <li key={x.finding.itemId} className={styles.improve}>
                  <span className={`sev ${x.finding.level}`} />
                  <span className={styles.rowMain}><b>{x.finding.title}</b><small>{LEVEL_LABEL[x.finding.level]}{x.finding.owner ? ` · ${x.finding.owner}` : " · sorumlu yok"}</small></span>
                  <span className={styles.gain}>{x.gain > 0 ? `+${x.gain} puan` : "risk ↓"}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={styles.card}>
          <div className={styles.cardHead}><b>SİPER analiz özeti</b></div>
          <ul className={styles.checks}>
            <li className={s.provisional ? styles.warn : ""}>{s.provisional ? `Tarama sürüyor: ${s.progress.answered}/${s.progress.total} soru` : "Tarama tamamlandı"}</li>
            <li className={building ? "" : styles.warn}>{building ? "Dijital tesis modeli tanımlı" : "Dijital tesis örnek yerleşimde"}</li>
            <li>{scen.length} senaryo oynatıldı{broken ? `, ${broken} tanesinde kopuk adım var` : ""}</li>
            <li>{CHAINS.length} risk zinciri kontrol edildi, {chains.length} tanesi açık</li>
            <li>{opt.steps.length} iyileştirme önerisi sıralandı</li>
          </ul>
          <Link href="/ozet" className="btn btn-ink">{TERMS[segment].summary} ve PDF</Link>
        </div>
      </section>
    </>
  );
}

// ---------------------------------------------------------------- güvenlik analizi

function Analysis({ row, segment }: { row: SiteRow; segment: SegmentId }) {
  const { chains } = useAnalysis(row, segment);
  const plan = useMemo(() => breakPlan(chains), [chains]);
  const scores = row.s.scores;
  return (
    <>
      <section className={styles.card}>
        <div className={styles.cardHead}><b>Alanlara göre güvenlik</b><span className="muted">En zayıf alan en üstte</span></div>
        <ul className={styles.bars}>
          {[...scores].sort((a, b) => (a.score ?? 101) - (b.score ?? 101)).map((sc) => (
            <li key={sc.area}>
              <span className={styles.barName}>{areaNo(sc.area, segment)} {areaName(sc.area, segment)}</span>
              <span className={styles.barTrack}><span style={{ width: `${sc.score ?? 0}%`, background: pctColor(sc.score) }} /></span>
              <span className={styles.barVal}>{sc.score === null ? "taranmadı" : sc.score}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHead}><b>Risk zincirleri</b><span className="muted">Birlikte büyük tehlike oluşturan eksikler</span></div>
        {chains.length === 0 ? <p className="muted">Açık risk zinciri yok. {CHAINS.length} zincir kontrol edildi.</p> : (
          <>
            <p className={styles.small}>Şu {plan.length} işi bu sırayla yaparsanız açık zincirlerin hepsi kırılır:</p>
            <ol className={styles.plan}>
              {plan.map((p, i) => (
                <li key={p.finding.itemId}>
                  <span className={styles.step}>{i + 1}</span>
                  <span className={styles.rowMain}>
                    <b>{p.finding.title}</b>
                    <small>{p.breaks.length > 0 && <>Kırar: {p.breaks.map((c) => c.name).join(", ")}</>}{p.breaks.length > 0 && p.weakens.length > 0 && " · "}{p.weakens.length > 0 && <>Zayıflatır: {p.weakens.map((c) => c.name).join(", ")}</>}</small>
                  </span>
                </li>
              ))}
            </ol>
            <ul className={styles.chains}>{chains.map((c) => <Chain key={c.def.id} c={c} segment={segment} />)}</ul>
          </>
        )}
      </section>
    </>
  );
}

function Chain({ c, segment }: { c: ActiveChain; segment: SegmentId }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={`${styles.chain} ${c.level === "kritik" ? styles.hot : ""}`}>
      <button type="button" className={styles.chainHead} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className={styles.chainBadge}>{c.level === "kritik" ? "KRİTİK ZİNCİR" : "YÜKSEK ZİNCİR"}</span>
        <b>{c.def.name}</b>
        <span className="muted">{c.def.effect}</span>
      </button>
      {open && (
        <div className={styles.chainBody}>
          <p>{c.def.why}</p>
          {c.hotZones.length > 0 && <p className={styles.zoneWarn}>Aynı yerde birden çok zayıf halka: <b>{c.hotZones.join(", ")}</b></p>}
          <ul className={styles.links}>
            {c.links.map((l) => (
              <li key={l.itemId} className={styles["l_" + (l.state === "zayif" ? "kirik" : l.state)]}>
                <span className={styles.dot} />
                <span>{l.state === "zayif" ? l.finding!.title : itemFor(l.itemId, segment)?.question}<span className="muted"> · {l.state === "zayif" ? LEVEL_LABEL[l.finding!.level] : l.state === "saglam" ? "sağlam" : "taranmadı"}</span></span>
              </li>
            ))}
          </ul>
          <p className={styles.small}><b>Kırmak için:</b> {c.fix.map((f) => f.title).join("; ")}.</p>
        </div>
      )}
    </li>
  );
}

// ---------------------------------------------------------------- senaryo laboratuvarı

function Lab({ row, segment, context }: { row: SiteRow; segment: SegmentId; context: string }) {
  const { scen } = useAnalysis(row, segment);
  const [sel, setSel] = useState(scen[0]?.scenario.id);
  const [shown, setShown] = useState(99);
  const cur = scen.find((x) => x.scenario.id === sel) ?? scen[0];

  function play() {
    setShown(0);
    cur.steps.forEach((_, i) => window.setTimeout(() => setShown(i + 1), 650 * (i + 1)));
  }

  return (
    <div className={styles.lab}>
      <ul className={styles.scenList} aria-label="Senaryolar">
        {scen.map((r) => (
          <li key={r.scenario.id}>
            <button type="button" aria-pressed={r.scenario.id === cur.scenario.id} onClick={() => { setSel(r.scenario.id); setShown(99); }}>
              <span className={styles.icon} aria-hidden="true">{r.scenario.icon}</span>
              <span className={styles.rowMain}>
                <b>{r.scenario.name}</b>
                <small>{r.breakAt !== null ? `Kopuk: ${r.steps[r.breakAt].step.name}` : r.readiness === null ? "Taranmadı" : "Kopuk adım yok"}</small>
              </span>
              <span className={styles.pct} style={{ color: pctColor(r.readiness) }}>{r.readiness === null ? "—" : `%${r.readiness}`}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className={styles.labMain}>
        <ScenarioView r={cur} segment={segment} shown={shown} onPlay={play} />
        <ScenarioStory scenario={scenarioText(cur)} context={context} />
      </div>
    </div>
  );
}

function ScenarioView({ r, segment, shown, onPlay }: { r: ScenarioResult; segment: SegmentId; shown: number; onPlay: () => void }) {
  const fixes = r.steps.flatMap((s) => s.links).filter((l) => l.state === "kirik" || l.state === "zayif");
  const uniq = [...new Map(fixes.map((l) => [l.itemId, l])).values()];
  return (
    <section className={styles.card}>
      <div className={styles.scenHead}>
        <span className={styles.bigIcon} aria-hidden="true">{r.scenario.icon}</span>
        <div className={styles.rowMain}>
          <h2>{r.scenario.name}</h2>
          <p className="muted">{r.scenario.intro}</p>
        </div>
        <div className={styles.scenScore}>
          <Ring value={r.readiness} size={84} color={pctColor(r.readiness)} label="Senaryo hazırlığı" />
          <small>Senaryo hazırlığı</small>
        </div>
      </div>
      <button type="button" className="btn btn-signal" onClick={onPlay} style={{ alignSelf: "flex-start" }}>▶ Senaryoyu oynat</button>
      <ol className={styles.timeline}>
        {r.steps.map((s, i) => (
          <li key={s.step.name} className={`${styles["t_" + s.state]} ${i < shown ? styles.tIn : styles.tOut} ${r.breakAt === i ? styles.tBreak : ""}`}>
            <span className={styles.tDot}>{i + 1}</span>
            <div className={styles.tBody}>
              <div className={styles.tTop}><b>{s.step.name}</b><span className={styles.tState}>{STATE_LABEL[s.state]}{s.partial ? " · eksik tarama" : ""}</span></div>
              <p>{s.step.goal}</p>
              {r.breakAt === i && <p className={styles.tAlert}>Zincir burada kopuyor. Sonraki adımlar bu yüzden aksayabilir.</p>}
              <ul className={styles.links}>
                {s.links.map((l) => (
                  <li key={l.itemId} className={styles["l_" + l.state]}>
                    <span className={styles.dot} />
                    <span>{l.finding && l.state !== "saglam" ? l.finding.title : itemFor(l.itemId, segment)?.question}</span>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
      {uniq.length > 0 && (
        <div className={styles.fixBox}>
          <b>Bu senaryoyu güçlendirmek için {uniq.length} iş</b>
          <ul>{uniq.map((l) => <li key={l.itemId}><span className={`sev ${l.finding?.level ?? "orta"}`} />{l.finding?.title ?? itemFor(l.itemId, segment)?.question}</li>)}</ul>
          <Link href="/eylemler">Eylemlerde ata →</Link>
        </div>
      )}
      <p className={styles.small}>Senaryo hazırlığı, bu senaryoyla ilgili {r.total} sorudan taranmış {r.covered} tanesinin cevaplarından hesaplanır (Uygun tam, Kısmen yarım puan). Süre ya da sonuç tahmini değildir.</p>
    </section>
  );
}

// ---------------------------------------------------------------- önlem optimizasyonu

const BUDGETS = [
  { units: 5, label: "Küçük", desc: "Birkaç ucuz iş" },
  { units: 15, label: "Orta", desc: "Bir dönemlik iyileştirme" },
  { units: 40, label: "Geniş", desc: "Yıllık plan" },
  { units: 999, label: "Hepsi", desc: "Bütçe sınırı yok" },
];

function Optimizer({ row }: { row: SiteRow }) {
  const [budget, setBudget] = useState(15);
  const opt = useMemo(() => optimize(row.assessment, row.s.findings, budget), [row, budget]);
  const used = opt.steps.reduce((s, x) => s + x.units, 0);
  const pts = [opt.base ?? 0, ...opt.steps.map((x) => x.scoreAfter)];
  const final = pts[pts.length - 1];
  const many = pts.length > 9;
  const shownPts = many ? pts.filter((_, i) => i === 0 || i === pts.length - 1 || i % Math.ceil(pts.length / 8) === 0) : pts;
  return (
    <>
      <section className={styles.card}>
        <div className={styles.cardHead}><b>Ne kadar kaynak ayırabilirsiniz?</b></div>
        <div className={styles.budgets} role="radiogroup" aria-label="Bütçe">
          {BUDGETS.map((b) => (
            <button key={b.units} type="button" role="radio" aria-checked={budget === b.units} onClick={() => setBudget(b.units)}>
              <b>{b.label}</b><small>{b.desc}</small>
            </button>
          ))}
        </div>
        <p className={styles.small}>
          Her işin ağırlığı Eylemler&apos;de girilen maliyete göre sayılır: düşük {COST_UNITS.dusuk}, orta {COST_UNITS.orta}, yüksek {COST_UNITS.yuksek} birim. Maliyeti girilmemiş işler orta sayılır. Kritik riskler bütçeden bağımsız her zaman ilk sıradadır.
        </p>
      </section>

      <section className={styles.optTop}>
        <div className={styles.card}>
          <span className="label">Puan</span>
          <div className={styles.fromTo}><span>{opt.base ?? "—"}</span><i>→</i><strong>{final}</strong><em>+{final - (opt.base ?? 0)}</em></div>
          <p className={styles.small}>{opt.steps.length} iş · {used} birim{opt.skipped.length ? ` · ${opt.skipped.length} iş bütçe dışında kaldı` : ""}</p>
        </div>
        <div className={`${styles.card} ${styles.wideCard}`}>
          <ScoreLine points={shownPts} labels={many ? [] : ["Şimdi", ...opt.steps.map((_, i) => `${i + 1}`)]} />
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardHead}><b>Önerilen sıra</b><Link href="/eylemler">Eylemlere git →</Link></div>
        {opt.steps.length === 0 ? <p className="muted">Bu bütçeyle yapılabilecek açık iş yok.</p> : (
          <ol className={styles.plan}>
            {opt.steps.map((x, i) => (
              <li key={x.finding.itemId}>
                <span className={styles.step}>{i + 1}</span>
                <span className={styles.rowMain}>
                  <b>{x.finding.title}</b>
                  <small>
                    {LEVEL_LABEL[x.finding.level]} · maliyet: {x.finding.record?.cost ? COST_LABEL[x.finding.record.cost] : "girilmemiş"} · {x.units} birim
                    {x.finding.owner ? ` · ${x.finding.owner}` : ""}
                  </small>
                </span>
                <span className={styles.gain}>{x.gain > 0 ? `+${x.gain}` : "±0"}<small>→ {x.scoreAfter}</small></span>
              </li>
            ))}
          </ol>
        )}
        <p className={styles.small}>Puan artışı, iş yapılıp sahada yeniden “Uygun” işaretlendiğinde gerçekleşir. ±0 görünen işler puanı yuvarlama nedeniyle değiştirmese de riski azaltır.</p>
      </section>
    </>
  );
}
