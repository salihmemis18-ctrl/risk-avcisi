"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import ReportForm from "@/components/ReportForm";
import { readQr, submitReport } from "@/data/reports";
import type { QrCard } from "@/core/types";
import { TERMS } from "@/core/terms";
import s from "./qr.module.css";

/** QR afişinden açılan, giriş gerektirmeyen "Bir risk gördüm" sayfası. */
export default function QrReportPage() {
  const { token } = useParams<{ token: string }>();
  const [card, setCard] = useState<QrCard | null | undefined>(undefined);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    readQr(String(token)).then(setCard).catch(() => setCard(null));
  }, [token]);

  return (
    <main className={s.page}>
      <span className="wordmark">risk avcısı<span>.</span></span>
      {card === undefined && <p className="muted">Yükleniyor…</p>}
      {card === null && (
        <section className={s.box}>
          <h1>Bu QR kodu geçerli değil.</h1>
          <p className="muted">Afiş yenilenmiş ya da kaldırılmış olabilir. Riski doğrudan bir yetkiliye söyle.</p>
        </section>
      )}
      {card && !sent && (
        <section className={s.box}>
          <span className="label">{card.orgName} · {card.siteName}</span>
          <h1>Bir risk mi gördün?</h1>
          <p className="muted">
            Gördüğün tehlikeyi yaz, istersen fotoğrafını ekle. Bildirim doğrudan {TERMS[card.segment].site} sorumlusuna gider.
            Giriş gerekmez, adın zorunlu değil.
          </p>
          <ReportForm
            segment={card.segment}
            askName
            submitLabel="Bildirimi gönder"
            onSubmit={async (d) => {
              await submitReport({
                orgId: card.orgId,
                siteId: card.siteId,
                place: d.place,
                text: d.text,
                area: d.area,
                photo: d.photo,
                reporterName: d.name?.trim() || undefined,
                via: "qr",
                token: card.token,
              });
              setSent(true);
            }}
          />
          <p className={s.emergency}>Acil bir durum varsa önce 112’yi ara.</p>
        </section>
      )}
      {card && sent && (
        <section className={s.box}>
          <h1>Teşekkürler.</h1>
          <p className="muted">Bildirimin {card.siteName} sorumlusuna ulaştı. Riskleri görüp söyleyen herkes bu yeri daha güvenli yapar.</p>
          <button type="button" className="btn" onClick={() => setSent(false)}>Başka bir risk bildir</button>
        </section>
      )}
    </main>
  );
}
