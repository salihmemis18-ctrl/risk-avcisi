"use client";

import { useState } from "react";
import { areasFor } from "@/core/checklist";
import type { AreaId, SegmentId } from "@/core/types";
import { shrinkPhoto } from "./photo";
import s from "./report.module.css";

export interface ReportDraft {
  place: string;
  text: string;
  area?: AreaId;
  photo?: string;
  name?: string;
}

/** "Bir risk gördüm" formu: hem uygulamada hem QR sayfasında aynı. */
export default function ReportForm({
  segment,
  onSubmit,
  askName,
  submitLabel = "Bildir",
  before,
}: {
  segment: SegmentId;
  onSubmit: (d: ReportDraft) => Promise<void>;
  askName?: boolean;
  submitLabel?: string;
  before?: React.ReactNode;
}) {
  const [d, setD] = useState<ReportDraft>({ place: "", text: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = (p: Partial<ReportDraft>) => setD((x) => ({ ...x, ...p }));

  return (
    <form
      className={s.form}
      onSubmit={async (e) => {
        e.preventDefault();
        setErr(null);
        if (d.place.trim().length < 2) return setErr("Nerede olduğunu yaz.");
        if (d.text.trim().length < 5) return setErr("Ne gördüğünü kısaca yaz.");
        setBusy(true);
        try {
          await onSubmit(d);
          setD({ place: "", text: "" });
        } catch (x) {
          setErr(x instanceof Error && x.message ? x.message : "Gönderilemedi. Bağlantını kontrol edip tekrar dene.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {before}
      <label className="field">
        <span>Nerede?</span>
        <input className="input" value={d.place} onChange={(e) => set({ place: e.target.value })} placeholder="Ör. B blok 2. kat koridor" maxLength={120} />
      </label>
      <label className="field">
        <span>Ne gördün?</span>
        <textarea className="input" rows={3} value={d.text} onChange={(e) => set({ text: e.target.value })} placeholder="Ör. Koridordaki yüksek dolap duvara bağlı değil, sallanıyor." maxLength={600} />
      </label>
      <fieldset className={s.areas}>
        <legend>Hangi konu? (isteğe bağlı)</legend>
        {areasFor(segment).map((a) => (
          <button key={a.id} type="button" aria-pressed={d.area === a.id} onClick={() => set({ area: d.area === a.id ? undefined : a.id })}>
            {a.name}
          </button>
        ))}
      </fieldset>
      <div className={s.photo}>
        {d.photo ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.photo} alt="Eklenen fotoğraf" />
            <button type="button" className="btn btn-sm" onClick={() => set({ photo: undefined })}>Fotoğrafı kaldır</button>
          </>
        ) : (
          <label className="btn btn-sm">
            Fotoğraf ekle
            <input
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  set({ photo: await shrinkPhoto(f) });
                } catch (x) {
                  setErr(x instanceof Error ? x.message : "Fotoğraf eklenemedi.");
                }
              }}
            />
          </label>
        )}
        <span className={s.hint}>Fotoğrafta insan yüzü olmamasına dikkat et.</span>
      </div>
      {askName && (
        <label className="field">
          <span>Adın (isteğe bağlı)</span>
          <input className="input" value={d.name ?? ""} onChange={(e) => set({ name: e.target.value })} placeholder="Boş bırakırsan adsız gider" maxLength={60} />
        </label>
      )}
      {err && <p className="signal" role="alert">{err}</p>}
      <button type="submit" className="btn btn-signal" disabled={busy}>{busy ? "Gönderiliyor…" : submitLabel}</button>
    </form>
  );
}
