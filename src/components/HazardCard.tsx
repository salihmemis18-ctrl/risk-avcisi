"use client";

import { useState } from "react";
import { HAZARD_LABEL, HAZARD_ORDER, LEVEL_RANK, LEVEL_TR, pgaClass, TDTH_CREDIT, THINKHAZARD_CREDIT } from "@/core/hazards";
import type { HazardCode, HazardLevel, Site, SiteHazards } from "@/core/types";
import s from "./hazard.module.css";

const levelCls = (l: HazardLevel) => (l === "HIG" ? s.hig : l === "MED" ? s.med : l === "LOW" || l === "VLO" ? s.low : s.none);

/** Kampüsün konum tehlikesi. Düzenleme yetkisi varsa il/ilçe ve TDTH değeri girilebilir. */
export default function HazardCard({
  site,
  orgId,
  canEdit,
  onSaved,
  compact,
}: {
  site: Site;
  orgId: string;
  canEdit: boolean;
  onSaved?: () => void | Promise<void>;
  compact?: boolean;
}) {
  const hz = site.hazards;
  const [edit, setEdit] = useState(false);
  const empty = !hz?.thinkhazard && hz?.pga475 === undefined;

  return (
    <div className={s.card}>
      <div className={s.head}>
        <b>Konum tehlikesi</b>
        {hz?.thinkhazard && <span className="muted">{hz.thinkhazard.name}</span>}
        {canEdit && !edit && (
          <button type="button" className="btn btn-sm" onClick={() => setEdit(true)}>
            {empty ? "Konumu gir" : "Güncelle"}
          </button>
        )}
      </div>

      {empty && !edit && (
        <p className={s.hint}>
          {canEdit
            ? "İl ve ilçeyi girince taşkın, heyelan, yangın gibi tehlikeler kendiliğinden gelir; deprem için AFAD haritasındaki değeri yazarsın."
            : "Bu kampüsün konum tehlikesi henüz girilmedi."}
        </p>
      )}

      {!empty && !edit && <Levels hz={hz!} compact={compact} />}

      {edit && <Editor site={site} orgId={orgId} onDone={async () => { setEdit(false); await onSaved?.(); }} onCancel={() => setEdit(false)} />}
    </div>
  );
}

export function Levels({ hz, compact }: { hz: SiteHazards; compact?: boolean }) {
  const th = hz.thinkhazard?.levels ?? {};
  const rows = HAZARD_ORDER.filter((c) => th[c] && th[c] !== "no-data").sort((a, b) => LEVEL_RANK[th[b]!] - LEVEL_RANK[th[a]!]);
  const eq = hz.pga475 !== undefined ? pgaClass(hz.pga475) : null;
  const shown = compact ? rows.filter((c) => LEVEL_RANK[th[c]!] >= 2) : rows;
  return (
    <>
      <ul className={s.list}>
        <li>
          <span>Deprem</span>
          {eq ? (
            <span className={`${s.lv} ${levelCls(eq.level)}`}>{eq.label} · <span className="m">{hz.pga475!.toFixed(2)} g</span></span>
          ) : (
            <span className={`${s.lv} ${s.none}`}>TDTH değeri girilmedi</span>
          )}
        </li>
        {shown.map((c: HazardCode) => (
          <li key={c}>
            <span>{HAZARD_LABEL[c]}</span>
            <span className={`${s.lv} ${levelCls(th[c]!)}`}>{LEVEL_TR[th[c]!]}</span>
          </li>
        ))}
        {compact && rows.length > shown.length && <li className={s.more}>ve {rows.length - shown.length} düşük seviye tehlike</li>}
      </ul>
      <p className={s.src}>
        Kaynak: {eq ? `${TDTH_CREDIT}, 475 yıllık PGA` : ""}{eq && hz.thinkhazard ? "; " : ""}{hz.thinkhazard ? THINKHAZARD_CREDIT : ""}.
        {hz.thinkhazard && " Bölgesel bir modeldir; dere yatağı, eğim gibi yerel durumlar sahada ayrıca değerlendirilir."}
        {eq && " Deprem sınıfı, 1996 deprem bölgeleri ivme aralıklarına göre Risk Avcısı yorumudur; resmi derece değildir."}
      </p>
    </>
  );
}

function Editor({ site, orgId, onDone, onCancel }: { site: Site; orgId: string; onDone: () => Promise<void>; onCancel: () => void }) {
  const [il, setIl] = useState(site.province ?? "");
  const [ilce, setIlce] = useState(site.district ?? "");
  const [pga, setPga] = useState(site.hazards?.pga475 !== undefined ? String(site.hazards.pga475) : "");
  const [th, setTh] = useState(site.hazards?.thinkhazard);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function lookup() {
    setErr(null);
    if (!il.trim() && !ilce.trim()) return setErr("İl ya da ilçe yaz.");
    setBusy("Tehlikeler getiriliyor…");
    try {
      const r = await fetch(`/api/tehlike?il=${encodeURIComponent(il.trim())}&ilce=${encodeURIComponent(ilce.trim())}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Alınamadı.");
      setTh({ code: j.code, name: j.name, levels: j.levels, fetchedAt: new Date().toISOString() });
      setNote(j.fallback ? "İlçe bulunamadı; il geneli gösteriliyor. İlçe adının yazımını kontrol edin." : null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Alınamadı.");
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    setErr(null);
    const p = pga.trim().replace(",", ".");
    const n = p ? Number(p) : undefined;
    if (n !== undefined && (!Number.isFinite(n) || n < 0 || n > 2)) return setErr("PGA değeri 0 ile 2 arasında bir sayı olmalı (ör. 0,32).");
    setBusy("Kaydediliyor…");
    try {
      const { saveSiteHazards } = await import("@/data/team");
      await saveSiteHazards(orgId, site.id, {
        province: il.trim() || undefined,
        district: ilce.trim() || undefined,
        hazards: {
          ...(th ? { thinkhazard: th } : {}),
          ...(n !== undefined ? { pga475: n, pgaEnteredAt: new Date().toISOString() } : {}),
        },
      });
      await onDone();
    } catch {
      setErr("Kaydedilemedi.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className={s.editor}>
      <div className={s.row2}>
        <label className="field"><span>İl</span><input className="input" value={il} onChange={(e) => setIl(e.target.value)} placeholder="İstanbul" /></label>
        <label className="field"><span>İlçe</span><input className="input" value={ilce} onChange={(e) => setIlce(e.target.value)} placeholder="Kadıköy" /></label>
      </div>
      <button type="button" className="btn btn-sm" onClick={lookup} disabled={!!busy}>Tehlikeleri getir</button>
      {note && <p className="signal">{note}</p>}
      {th && <Levels hz={{ thinkhazard: th }} />}
      <label className="field">
        <span>Deprem: TDTH 475 yıllık PGA değeri (g)</span>
        <input className="input" inputMode="decimal" value={pga} onChange={(e) => setPga(e.target.value)} placeholder="ör. 0,32" />
      </label>
      <p className={s.hint}>
        Değeri{" "}
        <a href="https://tdth.afad.gov.tr" target="_blank" rel="noreferrer">tdth.afad.gov.tr</a>{" "}
        adresinden e-Devlet ile girip kampüsün adresini sorgulayarak alın (PGA 475 katmanı). Bina güçlendirme kararı için yapı uzmanı raporu gerekir.
      </p>
      {err && <p className="signal" role="alert">{err}</p>}
      <div className={s.actions}>
        <button type="button" className="btn btn-ink btn-sm" onClick={save} disabled={!!busy}>{busy ?? "Kaydet"}</button>
        <button type="button" className="btn btn-sm" onClick={onCancel}>Vazgeç</button>
      </div>
    </div>
  );
}
