"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import QRCode from "qrcode";
import Shell from "@/components/Shell";
import { allowed } from "@/components/AuthProvider";
import { Redirect } from "@/components/EmptyOrg";
import { getRepo } from "@/data";
import type { Membership } from "@/data/firebase-repo";
import { ensureQr } from "@/data/reports";
import { TERMS } from "@/core/terms";
import type { Site } from "@/core/types";
import s from "./afis.module.css";

export default function AfisPage() {
  return (
    <Shell active="kurum">
      {(m) => (allowed(m, "org.manage") ? <Suspense fallback={<p className="muted">Yükleniyor…</p>}><Afis m={m} /></Suspense> : <Redirect to="/panel" />)}
    </Shell>
  );
}

function Afis({ m }: { m: Membership }) {
  const params = useSearchParams();
  const t = TERMS[m.segment];
  const [sites, setSites] = useState<Site[]>([]);
  const [siteId, setSiteId] = useState(params.get("yer") ?? "");
  const [token, setToken] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const site = sites.find((x) => x.id === siteId);

  useEffect(() => {
    getRepo().listSites(m.orgId).then((ss) => {
      setSites(ss);
      setSiteId((cur) => cur || ss[0]?.id || "");
    });
  }, [m.orgId]);

  async function make(renew = false) {
    if (!site) return;
    setBusy(true);
    setErr(null);
    try {
      const tk = await ensureQr({ orgId: m.orgId, siteId: site.id, orgName: m.orgName, siteName: site.name, segment: m.segment, current: site.reportToken, renew });
      if (tk !== site.reportToken) setSites((ss) => ss.map((x) => (x.id === site.id ? { ...x, reportToken: tk } : x)));
      setToken(tk);
    } catch {
      setErr("QR kodu oluşturulamadı. Bağlantını kontrol et.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    setToken(null);
    setQr(null);
    if (site) void make(false);
  }, [siteId, sites.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const url = token ? `${window.location.origin}/r/${token}` : "";
  useEffect(() => {
    if (!url) return;
    QRCode.toDataURL(url, { errorCorrectionLevel: "M", margin: 1, width: 720, color: { dark: "#0b0b0b", light: "#ffffff" } }).then(setQr);
  }, [url]);

  return (
    <div className={s.wrap}>
      <div className={`${s.controls} no-print`}>
        <div>
          <span className="label">QR afişi</span>
          <h1>Herkes risk bildirebilsin</h1>
          <p className="muted">
            Afişi yazdırıp koridorlara, öğretmenler odasına, mutfağa as. Kodu okutan herkes (çalışan, ziyaretçi, temizlik personeli) giriş yapmadan
            bu {t.site} için risk bildirebilir; bildirimler “Risk bildir” ekranına düşer.
          </p>
        </div>
        <div className={s.row}>
          <select className="input" value={siteId} onChange={(e) => setSiteId(e.target.value)} aria-label={t.Site}>
            {sites.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
          <button type="button" className="btn btn-ink" onClick={() => window.print()} disabled={!qr}>Yazdır</button>
          <button
            type="button"
            className="btn"
            disabled={busy || !token}
            onClick={() => {
              if (window.confirm("Kodu yenilersen asılı eski afişler çalışmaz. Devam edilsin mi?")) void make(true);
            }}
          >
            Kodu yenile
          </button>
        </div>
        {err && <p className="signal">{err}</p>}
        {url && <p className={s.url}>Bağlantı: <span className="m">{url}</span></p>}
      </div>

      <article className={s.poster}>
        <span className={s.brand}>risk avcısı<i>.</i></span>
        <h2>Bir risk mi gördün?</h2>
        <p className={s.lead}>Okut, 30 saniyede bildir. Giriş gerekmez.</p>
        <div className={s.qr}>
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt="Risk bildirim QR kodu" />
          ) : (
            <span className="muted">{busy ? "Hazırlanıyor…" : ""}</span>
          )}
        </div>
        <ul className={s.examples}>
          <li>Duvara bağlı olmayan dolap, raf, ekran</li>
          <li>Önü kapalı ya da kilitli acil çıkış</li>
          <li>Açık kablo, ısınan priz, kırık cam</li>
          <li>Kırık korkuluk, sarkan tavan, kaygan zemin</li>
        </ul>
        <p className={s.place}>{m.orgName} · {site?.name}</p>
        <p className={s.small}>Acil bir durum ya da gaz kokusu varsa önce 112’yi arayın.</p>
      </article>
    </div>
  );
}
