"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Shell from "@/components/Shell";
import { allowed, useAuth } from "@/components/AuthProvider";
import { Redirect } from "@/components/EmptyOrg";
import ReportForm from "@/components/ReportForm";
import { getRepo } from "@/data";
import { visibleSites, type Membership } from "@/data/firebase-repo";
import { handleReport, listReports, myReports, REPORT_STATE_LABEL, submitReport } from "@/data/reports";
import { areaName, itemsFor } from "@/core/checklist";
import { TERMS } from "@/core/terms";
import type { AnswerStatus, RiskReport, Site } from "@/core/types";
import { DEMO_USER } from "@/components/session";
import s from "./bildir.module.css";
import { PageHelp } from "@/components/Guide";

export default function BildirPage() {
  return (
    <Shell active="bildir">
      {(m) => (allowed(m, "risk.report") ? <Bildir m={m} /> : <Redirect to="/nabiz" />)}
    </Shell>
  );
}

const ago = (iso: string) => {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 60) return `${Math.max(1, min)} dk önce`;
  if (min < 60 * 24) return `${Math.round(min / 60)} saat önce`;
  return new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
};

function Bildir({ m }: { m: Membership }) {
  const { demo } = useAuth();
  const t = TERMS[m.segment];
  const triage = allowed(m, "risk.triage");
  const [tab, setTab] = useState<"gelen" | "yeni" | "benim">(triage ? "gelen" : "yeni");
  const [sites, setSites] = useState<Site[]>([]);
  const [incoming, setIncoming] = useState<RiskReport[] | null>(null);
  const [mine, setMine] = useState<RiskReport[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const me = demo ? DEMO_USER[m.role] : m.name || m.email;

  const load = useCallback(async () => {
    setErr(null);
    try {
      const ss = await getRepo().listSites(m.orgId, visibleSites(m));
      setSites(ss);
      if (triage) setIncoming(await listReports(m.orgId, m.role === "org_admin" ? undefined : ss.map((x) => x.id)));
      setMine(await myReports(m.orgId, m.uid));
    } catch {
      setErr("Bildirimler yüklenemedi.");
    }
  }, [m, triage]);

  useEffect(() => {
    void load();
  }, [load]);

  const siteName = useMemo(() => Object.fromEntries(sites.map((x) => [x.id, x.name])), [sites]);
  const fresh = incoming?.filter((r) => r.state === "yeni") ?? [];
  const done = incoming?.filter((r) => r.state !== "yeni") ?? [];
  const say = (x: string) => {
    setToast(x);
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <div className={s.page}>
      <header>
        <span className="label">{m.orgName}</span>
        <h1>Bir risk gördüm</h1>
        <p className="muted">
          Gözüne çarpan her tehlikeyi bildir: {m.segment === "ev" ? "sabitlenmemiş dolap, bozuk priz, gaz kokusu yapan ocak" : "sabitlenmemiş dolap, kapalı acil çıkış, açık kablo"}. {m.segment === "ev" ? "Aile yöneticisi görür," : "Sorumlu kişi görür,"} gerekirse bulguya çevirir ve
          sonucu sana bildirir.
        </p>
        {allowed(m, "org.manage") && m.segment !== "ev" && (
          <p style={{ marginTop: 12 }}>
            <Link href="/afis" className="btn btn-sm">QR afişi yazdır</Link>{" "}
            <span className="muted" style={{ fontSize: 14 }}>Koridorlara asılan afişi okutan herkes, giriş yapmadan bildirebilir.</span>
          </p>
        )}
      </header>
      <PageHelp id="bildir">
              <p>Bir tehlike mi gördünüz? {m.segment === "ev" ? "Gevşek bir korkuluk, bozuk bir priz, devrilebilecek bir dolap." : "Kırık bir korkuluk, kilitli bir çıkış, açıkta bir kablo."} Yerini ve ne gördüğünüzü yazın, mümkünse fotoğraf ekleyin. {TERMS[m.segment].admin} değerlendirir ve size sonucu bildirir.</p>
              <p><b>Yangın, gaz kokusu ya da yaralı varsa önce 112'yi arayın.</b> Bu ekran acil çağrı yerine geçmez.</p>
            </PageHelp>

      <div role="tablist" className={s.tabs}>
        {triage && (
          <button type="button" role="tab" aria-selected={tab === "gelen"} onClick={() => setTab("gelen")}>
            Gelen bildirimler {fresh.length > 0 && <b className={s.badge}>{fresh.length}</b>}
          </button>
        )}
        <button type="button" role="tab" aria-selected={tab === "yeni"} onClick={() => setTab("yeni")}>Yeni bildirim</button>
        <button type="button" role="tab" aria-selected={tab === "benim"} onClick={() => setTab("benim")}>Bildirimlerim</button>
      </div>

      {err && <p className="signal">{err}</p>}
      {toast && <p className={s.toast} role="status">{toast}</p>}

      {tab === "yeni" && (
        <section className="panel">
          <ReportForm
            segment={m.segment}
            before={<SitePicker sites={sites} label={t.Site} />}
            onSubmit={async (d) => {
              const siteId = (document.getElementById("bildir-yer") as HTMLSelectElement | null)?.value || sites[0]?.id;
              if (!siteId) throw new Error(`Önce bir ${t.site} seç.`);
              await submitReport({ orgId: m.orgId, siteId, place: d.place, text: d.text, area: d.area, photo: d.photo, reporterUid: m.uid, reporterName: me, via: "uygulama" });
              say("Bildirimin gönderildi. Teşekkürler.");
              await load();
              setTab("benim");
            }}
          />
        </section>
      )}

      {tab === "benim" && (
        <section>
          {mine === null ? <p className="muted">Yükleniyor…</p> : mine.length === 0 ? (
            <p className={s.empty}>Henüz bildirimin yok. Bir risk gördüğünde “Yeni bildirim” sekmesinden yazabilirsin.</p>
          ) : (
            <ul className={s.list}>
              {mine.map((r) => (
                <li key={r.id} className={s.card}>
                  <div className={s.top}>
                    <span className={`${s.state} ${s[r.state]}`}>{REPORT_STATE_LABEL[r.state]}</span>
                    <span className="muted">{siteName[r.siteId] ?? ""} · {ago(r.createdAt)}</span>
                  </div>
                  <b>{r.text}</b>
                  <span className="muted">{r.place}</span>
                  {r.handleNote && <p className={s.reply}><span className="label">{r.handledBy}</span><br />{r.handleNote}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === "gelen" && triage && (
        <section className={s.stack}>
          {incoming === null ? <p className="muted">Yükleniyor…</p> : fresh.length === 0 ? (
            <p className={s.empty}>{m.segment === "ev" ? "Bekleyen bildirim yok. Aile üyeleri gördükleri riskleri buradan bildirebilir." : `Bekleyen bildirim yok. yukarıdaki QR afişini yazdırıp ${t.site} içinde görünür yerlere asarsanız herkes bildirebilir.`}</p>
          ) : (
            <ul className={s.list}>
              {fresh.map((r) => (
                <Incoming key={r.id} r={r} m={m} me={me} siteName={siteName[r.siteId] ?? ""} onDone={async (msg) => { say(msg); await load(); }} />
              ))}
            </ul>
          )}
          {done.length > 0 && (
            <details className={s.done}>
              <summary>Sonuçlananlar ({done.length})</summary>
              <ul className={s.list}>
                {done.map((r) => (
                  <li key={r.id} className={s.card}>
                    <div className={s.top}>
                      <span className={`${s.state} ${s[r.state]}`}>{REPORT_STATE_LABEL[r.state]}</span>
                      <span className="muted">{siteName[r.siteId] ?? ""} · {r.handledBy}</span>
                    </div>
                    <b>{r.text}</b>
                    <span className="muted">{r.place}{r.handleNote ? ` · ${r.handleNote}` : ""}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      )}
    </div>
  );
}

function SitePicker({ sites, label }: { sites: Site[]; label: string }) {
  if (sites.length <= 1) return <input type="hidden" id="bildir-yer" value={sites[0]?.id ?? ""} />;
  return (
    <label className="field">
      <span>{label}</span>
      <select id="bildir-yer" className="input" defaultValue={sites[0]?.id}>
        {sites.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </select>
    </label>
  );
}

function Incoming({ r, m, me, siteName, onDone }: { r: RiskReport; m: Membership; me: string; siteName: string; onDone: (msg: string) => Promise<void> }) {
  const [mode, setMode] = useState<"none" | "bulgu" | "cozuldu" | "risk_degil">("none");
  const [note, setNote] = useState("");
  const [itemId, setItemId] = useState("");
  const [status, setStatus] = useState<AnswerStatus>("uygun_degil");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const items = useMemo(() => {
    const all = itemsFor(m.segment);
    return r.area ? [...all.filter((i) => i.area === r.area), ...all.filter((i) => i.area !== r.area)] : all;
  }, [m.segment, r.area]);

  async function run(fn: () => Promise<string>) {
    setBusy(true);
    setErr(null);
    try {
      await onDone(await fn());
      setMode("none");
    } catch (x) {
      setErr(x instanceof Error && x.message ? x.message : "Kaydedilemedi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className={s.card}>
      <div className={s.top}>
        <span className={`${s.state} ${s.yeni}`}>Yeni</span>
        <span className="muted">{siteName} · {ago(r.createdAt)} · {r.via === "qr" ? `QR${r.reporterName ? `, ${r.reporterName}` : ", adsız"}` : r.reporterName}</span>
      </div>
      <div className={s.body}>
        {r.photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={r.photo} alt="Bildirim fotoğrafı" />
        )}
        <div>
          <b>{r.text}</b>
          <span className="muted">{r.place}{r.area ? ` · ${areaName(r.area, m.segment)}` : ""}</span>
        </div>
      </div>

      {mode === "none" && (
        <div className={s.actions}>
          <button type="button" className="btn btn-signal btn-sm" onClick={() => setMode("bulgu")}>Bulguya çevir</button>
          <button type="button" className="btn btn-sm" onClick={() => setMode("cozuldu")}>Hemen çözüldü</button>
          <button type="button" className="btn btn-sm" onClick={() => setMode("risk_degil")}>Risk değil</button>
        </div>
      )}

      {mode === "bulgu" && (
        <form
          className={s.form}
          onSubmit={(e) => {
            e.preventDefault();
            if (!itemId) return setErr("Bildirimin hangi maddeye uyduğunu seç.");
            void run(async () => {
              const repo = getRepo();
              const a = await repo.latestAssessment({ orgId: m.orgId, siteId: r.siteId });
              if (!a) throw new Error("Bu yer için henüz saha taraması açılmamış. Değerlendirici taramayı açınca bulguya çevirebilirsin.");
              await repo.saveAnswer(a, {
                itemId,
                status,
                note: `Bildirim: ${r.text} (${r.place})`.slice(0, 500),
                ...(r.photo ? { photo: r.photo } : {}),
                answeredAt: new Date().toISOString(),
                answeredBy: m.uid,
                fromReport: r.id,
              });
              await handleReport(r, { state: "bulgu", by: me, note: note || "Bulgu olarak eylemlere eklendi.", itemId });
              return "Bulguya çevrildi; Eylemler’de görünür.";
            });
          }}
        >
          <label className="field">
            <span>Hangi maddeye uyuyor?</span>
            <select className="input" value={itemId} onChange={(e) => setItemId(e.target.value)}>
              <option value="">Seç…</option>
              {items.map((i) => (
                <option key={i.id} value={i.id}>{areaName(i.area, m.segment)} · {i.question}</option>
              ))}
            </select>
          </label>
          <div className={s.seg} role="radiogroup" aria-label="Durum">
            {(["uygun_degil", "kismen"] as AnswerStatus[]).map((x) => (
              <button key={x} type="button" role="radio" aria-checked={status === x} onClick={() => setStatus(x)}>{x === "uygun_degil" ? "Uygun değil" : "Kısmen"}</button>
            ))}
          </div>
          <label className="field">
            <span>Bildirene not (isteğe bağlı)</span>
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ör. Teknik ekibe iletildi, bu hafta sabitlenecek." />
          </label>
          {err && <p className="signal">{err}</p>}
          <div className={s.actions}>
            <button type="submit" className="btn btn-signal btn-sm" disabled={busy}>{busy ? "Kaydediliyor…" : "Bulguya çevir"}</button>
            <button type="button" className="btn btn-sm" onClick={() => setMode("none")}>Vazgeç</button>
          </div>
        </form>
      )}

      {(mode === "cozuldu" || mode === "risk_degil") && (
        <form
          className={s.form}
          onSubmit={(e) => {
            e.preventDefault();
            if (note.trim().length < 5) return setErr(mode === "cozuldu" ? "Ne yapıldığını kısaca yaz." : "Neden risk olmadığını kısaca yaz.");
            void run(async () => {
              await handleReport(r, { state: mode, by: me, note });
              return mode === "cozuldu" ? "Çözüldü olarak kapatıldı." : "Risk değil olarak kapatıldı.";
            });
          }}
        >
          <label className="field">
            <span>{mode === "cozuldu" ? "Ne yapıldı?" : "Neden risk değil?"}</span>
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder={mode === "cozuldu" ? "Ör. Minderler kaldırıldı, kapı önü boşaltıldı." : "Ör. Dolap zaten duvara bağlı, kontrol ettim."} autoFocus />
          </label>
          {err && <p className="signal">{err}</p>}
          <div className={s.actions}>
            <button type="submit" className="btn btn-ink btn-sm" disabled={busy}>{busy ? "Kaydediliyor…" : "Kaydet"}</button>
            <button type="button" className="btn btn-sm" onClick={() => setMode("none")}>Vazgeç</button>
          </div>
        </form>
      )}
    </li>
  );
}
