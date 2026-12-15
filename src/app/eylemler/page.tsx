"use client";

import Link from "next/link";
import { useState } from "react";
import { AREA_BY_ID, areaName } from "@/core/checklist";
import { closeRecord, COST_LABEL, isOverdue, LEVEL_LABEL, NEEDS_VERIFY, returnRecord, verifyRecord } from "@/core/scoring";
import type { CostBand, Finding } from "@/core/types";
import type { Membership } from "@/data/firebase-repo";
import { getRepo } from "@/data";
import Shell from "@/components/Shell";
import { EmptyOrg, Redirect } from "@/components/EmptyOrg";
import { visibleSites } from "@/data/firebase-repo";
import { shrinkPhoto } from "@/components/photo";
import { DEMO_USER, useSelectedSite } from "@/components/session";
import { allowed, useAuth } from "@/components/AuthProvider";
import { fmtDate, useOrgData } from "@/components/useOrgData";
import { analyzeChains, chainsOf, type ChainDef } from "@/core/siper";
import styles from "./eylemler.module.css";
import { TERMS } from "@/core/terms";
import { PageHelp } from "@/components/Guide";

type Filter = "acik" | "onay" | "geciken" | "kapandi" | "tumu";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "acik", label: "Açık" },
  { id: "onay", label: "Onay bekleyen" },
  { id: "geciken", label: "Geciken" },
  { id: "kapandi", label: "Kapanan" },
  { id: "tumu", label: "Tümü" },
];

export default function EylemlerPage() {
  const { membership, demo } = useAuth();
  const { org, rows, error, loaded, reload } = useOrgData(membership?.orgId, membership ? visibleSites(membership) : undefined);
  const [selected, setSelected] = useSelectedSite();
  const [filter, setFilter] = useState<Filter>("acik");

  async function resetDemo() {
    await getRepo().reset?.();
    await reload();
  }

  return (
    <Shell active="eylemler" onReset={resetDemo}>
      {(m) => {
        if (!allowed(m, "finding.view")) return <Redirect to={allowed(m, "guardian.view") ? "/nabiz" : "/profil"} />;
        if (error) return <p className="signal">{error}</p>;
        if (loaded && rows.length === 0) return <EmptyOrg m={m} />;
        const row = rows.find((r) => r.site.id === selected) ?? rows[0];
        if (!org || !row) return <p className="muted">Yükleniyor…</p>;
        const all = row.s.findings;
        const counts = {
          acik: all.filter((f) => f.state !== "kapandi").length,
          onay: all.filter((f) => f.state === "dogrulama").length,
          geciken: all.filter((f) => isOverdue(f)).length,
          kapandi: all.filter((f) => f.state === "kapandi").length,
          tumu: all.length,
        };
        const list = all.filter((f) =>
          filter === "acik" ? f.state !== "kapandi" : filter === "onay" ? f.state === "dogrulama" : filter === "geciken" ? isOverdue(f) : filter === "kapandi" ? f.state === "kapandi" : true,
        );
        const ref = { orgId: org.id, siteId: row.site.id };
        const answered = new Set(Object.values(row.assessment.answers).filter((a) => a.status !== "kontrol_edilemedi").map((a) => a.itemId));
        const links = chainsOf(analyzeChains(m.segment, all, answered));

        return (
          <>
            <header className={styles.head}>
              <span className="label">{org.name} · Eylemler</span>
              <h1>Bulguları kapat, kanıtını bırak.</h1>
              <div className={styles.sites} role="group" aria-label={TERMS[m.segment].Site}>
                {rows.map((r) => (
                  <button key={r.site.id} type="button" className="btn" aria-pressed={r.site.id === row.site.id} onClick={() => setSelected(r.site.id)}>
                    {r.site.name}
                  </button>
                ))}
              </div>
            </header>
            <PageHelp id="eylemler">
              <p>Taramada bulunan her eksik burada bir <b>iş</b> olarak durur. Amaç, listeyi boşaltmak.</p>
              <ol>
                <li><b>Sorumlu ata</b> (“Sorumlu ve maliyet” düğmesi): her işe bir isim ve gerekirse tahmini maliyet yazın. Son tarih risk seviyesine göre kendiliğinden gelir (kritik 7 gün, yüksek 30 gün).</li>
                <li><b>Başladık de:</b> iş başlayınca durumu güncelleyin; yönetici ilerlemeyi görür.</li>
                <li><b>Kanıtla kapat:</b> iş bitince ne yapıldığını yazın, fotoğraf ekleyin. Kritik işleri kapatan kişiden başka biri onaylar.</li>
              </ol>
              <p>Nereden başlayacağınızı bilmiyorsanız: önce <b>kritik</b> olanlar, sonra “risk zinciri” etiketli olanlar.</p>
            </PageHelp>

            <div className={styles.filters} role="tablist" aria-label="Filtre">
              {FILTERS.map((f) => (
                <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)}>
                  {f.label} <span className="m">{counts[f.id]}</span>
                </button>
              ))}
            </div>

            <ol className={styles.list}>
              {list.map((f) => (
                <FindingRow key={f.id} f={f} m={m} chains={links.get(f.itemId)} by={demo ? DEMO_USER[m.role] : m.name} byUid={demo ? `demo-${m.role}` : m.uid} onSave={async (rec) => { await getRepo().setFindingRecord(ref, f.itemId, rec); await reload(); }} />
              ))}
            </ol>
            {list.length === 0 && <p className="muted">Bu filtrede bulgu yok.</p>}
          </>
        );
      }}
    </Shell>
  );
}

function FindingRow({ f, m, chains, by, byUid, onSave }: { f: Finding; m: Membership; chains?: ChainDef[]; by: string; byUid: string; onSave: (rec: NonNullable<Finding["record"]>) => Promise<void> }) {
  const [mode, setMode] = useState<"none" | "assign" | "close" | "return">("none");
  const [owner, setOwner] = useState(f.owner ?? "");
  const [cost, setCost] = useState<CostBand | "">(f.record?.cost ?? "");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<string | undefined>();
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const late = isOverdue(f);
  const rec = f.record;

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setErr(null);
    try {
      await fn();
      setMode("none");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Kaydedilemedi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className={`${styles.item} ${f.state === "kapandi" ? styles.done : ""}`}>
      <div className={styles.main}>
        <div className={styles.level}><span className={`sev ${f.level}`} />{LEVEL_LABEL[f.level]} <span className="m muted">{f.score}</span></div>
        <div className={styles.text}>
          <strong>{f.title}</strong>
          <span className="muted">{areaName(f.area, m.segment)}{f.zone ? ` · ${f.zone}` : ""} · Soru: {f.question}</span>
          {chains && chains.length > 0 && (
            <Link href="/siper#analiz" className={styles.chainTag}>
              {chains.length === 1 ? `Risk zinciri: ${chains[0].name}` : `${chains.length} risk zincirinde halka`} →
            </Link>
          )}
        </div>
        <dl className={styles.meta}>
          <div><dt>Sorumlu</dt><dd>{f.owner ?? <span className="muted">Atanmadı</span>}</dd></div>
          <div><dt>Son tarih</dt><dd className={`m ${late ? "signal" : ""}`}>{fmtDate(f.dueAt)}{late ? " · gecikti" : ""}</dd></div>
          <div><dt>Durum</dt><dd>{f.state === "acik" ? "Açık" : f.state === "devam" ? "Devam ediyor" : f.state === "dogrulama" ? <span className="signal">Onay bekliyor</span> : `Kapandı · ${fmtDate(rec?.verifiedAt ?? rec?.closedAt)}`}</dd></div>
          {rec?.cost && <div><dt>Tahmini maliyet</dt><dd>{COST_LABEL[rec.cost]}</dd></div>}
        </dl>
      </div>

      {(f.state === "kapandi" || f.state === "dogrulama") && rec && (
        <div className={styles.evidence}>
          {rec.evidencePhoto && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={rec.evidencePhoto} alt="Kapanış kanıtı" />
          )}
          <p>
            <span className="label">Kanıt · {rec.closedBy}</span><br />{rec.evidenceNote}
            {rec.verifiedBy && <><br /><span className="label">Onaylayan · {rec.verifiedBy} · {fmtDate(rec.verifiedAt)}</span></>}
          </p>
        </div>
      )}

      {f.state === "devam" && rec?.returnNote && (
        <p className={styles.returned}><span className="label">Onaylanmadı, geri gönderildi</span><br />{rec.returnNote}</p>
      )}

      {f.state === "dogrulama" && rec && (
        <div className={styles.actions}>
          {allowed(m, "finding.verify") && rec.closedByUid !== byUid ? (
            <>
              <button type="button" className="btn btn-signal" disabled={busy} onClick={() => run(() => onSave(verifyRecord(rec, by, byUid)))}>Yerinde gördüm, onayla</button>
              <button type="button" className="btn" onClick={() => setMode(mode === "return" ? "none" : "return")}>Yetersiz, geri gönder</button>
            </>
          ) : (
            <span className="muted">Kritik bulgu: kapatan kişi dışında bir yetkilinin ya da değerlendiricinin onayı bekleniyor.</span>
          )}
        </div>
      )}

      {mode === "return" && rec && (
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); void run(() => onSave(returnRecord(rec, reason))); }}>
          <label className={styles.wide}>
            <span className="label">Neden yetersiz?</span>
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ör. Kapının önündeki dolap hâlâ duruyor." autoFocus />
          </label>
          <button type="submit" className="btn btn-ink" disabled={busy}>Geri gönder</button>
        </form>
      )}

      {f.state !== "kapandi" && f.state !== "dogrulama" && (
        <div className={styles.actions}>
          {allowed(m, "finding.assign") && <button type="button" className="btn" onClick={() => setMode(mode === "assign" ? "none" : "assign")}>Sorumlu ve maliyet</button>}
          {allowed(m, "finding.start") && f.state === "acik" && (
            <button type="button" className="btn" disabled={busy} onClick={() => run(() => onSave({ ...rec, state: "devam", startedAt: new Date().toISOString() }))}>Başladık</button>
          )}
          {allowed(m, "finding.close") && <button type="button" className="btn btn-ink" onClick={() => setMode(mode === "close" ? "none" : "close")}>Kanıtla kapat</button>}
          {!allowed(m, "finding.start") && !allowed(m, "finding.close") && <span className="muted">Bu rolde yalnızca görüntüleme var.</span>}
        </div>
      )}

      {mode === "assign" && (
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); void run(() => onSave({ ...rec, state: rec?.state ?? "acik", owner: owner.trim() || undefined, cost: cost || undefined })); }}>
          <label>
            <span className="label">Sorumlu kişi</span>
            <input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Ör. Teknik işler sorumlusu" autoFocus />
          </label>
          <label>
            <span className="label">Tahmini maliyet</span>
            <select value={cost} onChange={(e) => setCost(e.target.value as CostBand | "")}>
              <option value="">Bilinmiyor</option>
              {(Object.keys(COST_LABEL) as CostBand[]).map((c) => <option key={c} value={c}>{COST_LABEL[c]}</option>)}
            </select>
          </label>
          <button type="submit" className="btn btn-ink" disabled={busy}>Kaydet</button>
        </form>
      )}

      {mode === "close" && (
        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => onSave(closeRecord(rec, by, note, photo, new Date(), { byUid, level: f.level })));
          }}
        >
          <label className={styles.wide}>
            <span className="label">Ne yapıldı? (zorunlu)</span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Ör. Zincir söküldü, kapıya panik bar takıldı; 2. kat çıkışı açık." />
          </label>
          <label className={styles.photo}>
            <span className="label">Kanıt fotoğrafı</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try { setPhoto(await shrinkPhoto(file)); } catch (x) { setErr(x instanceof Error ? x.message : "Fotoğraf eklenemedi."); }
              }}
            />
            {photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="Seçilen kanıt fotoğrafı" />
            )}
          </label>
          {NEEDS_VERIFY.includes(f.level) && (
            <p className={`muted ${styles.wide}`} style={{ margin: 0, fontSize: 13 }}>Kritik bulgu: kapattıktan sonra başka bir yetkili ya da değerlendirici yerinde görüp onaylayınca kesin kapanır.</p>
          )}
          <button type="submit" className="btn btn-signal" disabled={busy}>{NEEDS_VERIFY.includes(f.level) ? "Kapat ve onaya gönder" : "Kapat"}</button>
        </form>
      )}
      {err && <p className="signal" role="alert">{err}</p>}
    </li>
  );
}
