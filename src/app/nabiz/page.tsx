"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { roleLabel, TERMS, usesGroups } from "@/core/terms";
import type { ClassReport, NabizEvent, NabizKind, NabizResponse, NabizStatus, Site } from "@/core/types";
import { getRepo } from "@/data";
import { visibleSites, type Membership } from "@/data/firebase-repo";
import type { RosterPerson } from "@/data/nabiz";
import Shell, { useActiveNabiz, useToast } from "@/components/Shell";
import Icon from "@/components/Icon";
import { allowed, useAuth } from "@/components/AuthProvider";
import s from "../app.module.css";
import n from "./nabiz.module.css";
import { PageHelp } from "@/components/Guide";

const time = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) : "—");
const dateTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
const mmss = (ms: number) => {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(sec).padStart(2, "0")}`;
};
const ago = (iso: string, now: number) => {
  const sec = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (sec < 60) return `${sec} sn önce`;
  if (sec < 3600) return `${Math.floor(sec / 60)} dk önce`;
  return time(iso);
};

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

function useOnline() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const f = () => setOn(navigator.onLine);
    f();
    window.addEventListener("online", f);
    window.addEventListener("offline", f);
    return () => { window.removeEventListener("online", f); window.removeEventListener("offline", f); };
  }, []);
  return on;
}

const STATUS: { id: NabizStatus; label: string; sub: string; icon: string; cls: string }[] = [
  { id: "guvende", label: "Güvendeyim", sub: "Güvenli bir yerdeyim, yardıma ihtiyacım yok", icon: "✓", cls: n.safe },
  { id: "yardim", label: "Yardım lazım", sub: "Yaralıyım ya da yanımdakilerin yardıma ihtiyacı var", icon: "+", cls: n.help },
  { id: "mahsur", label: "Mahsur kaldım", sub: "Bulunduğum yerden çıkamıyorum", icon: "!", cls: n.trap },
];
const LABEL: Record<NabizStatus, string> = { guvende: "Güvende", yardim: "Yardım lazım", mahsur: "Mahsur" };

const PLACES = (seg: Membership["segment"]) =>
  seg === "ev" ? ["Evdeyim", "Evin dışında, güvende", "İşte / okulda", "Buluşma noktasında", "Yoldayım"] : ["Toplanma alanında", "Binanın dışında", "Binanın içinde", "Evdeyim", "Yoldayım"];
const NEEDS = (seg: Membership["segment"]) => ["Yaralıyım", "Yanımda yaralı var", "İlk yardım lazım", "Hareket edemiyorum", seg === "okul" ? "Yanımda çocuk / öğrenci var" : "Yanımda çocuk var", "İlacım lazım"];

const TIPS: Record<NabizStatus, string[]> = {
  guvende: ["Toplanma alanından ayrılma, sayım bitene kadar bekle.", "Binaya eşya almak için geri dönme.", "Telefon hatlarını meşgul etme; kısa mesaj tercih et."],
  yardim: ["Mümkünse güvenli bir yere geç ve olduğun yeri net yaz.", "Kanaması olan yere bastırarak tampon yap.", "Hayati tehlike varsa 112'yi ara."],
  mahsur: ["Hareket etme, toz kalkmasın; ağzını bir bezle ört.", "Düdük çal ya da boruya/duvara vurarak ses ver; bağırmak enerjini tüketir.", "Telefonunu tasarruf moduna al, yalnızca gerekince kullan.", "112'yi ara, yerini tarif et."],
};

export default function NabizPage() {
  return <Shell active="nabiz">{(m) => <Nabiz m={m} />}</Shell>;
}

/** Tanıtımda her rol, tatbikatı kendisi başlatıp ekranın nasıl değiştiğini görebilir. */
function DemoStart({ m }: { m: Membership }) {
  return (
    <div className={s.empty} style={{ marginTop: 16, textAlign: "left", display: "flex", flexDirection: "column", gap: 6 }}>
      <b>Tanıtım: bir tatbikat başlat</b>
      Gerçekte tatbikatı {TERMS[m.segment].admin.toLocaleLowerCase("tr")} başlatır. Burada bu rolün ekranının deprem anında nasıl göründüğünü görmek için başlatabilirsin.
      Örnek kişilerin cevapları birkaç saniye içinde gelir.
      <button
        type="button"
        className="btn btn-signal"
        style={{ marginTop: 12, alignSelf: "flex-start" }}
        onClick={async () => {
          const { startEvent } = await import("@/data/nabiz");
          await startEvent(m.orgId, { kind: "tatbikat", title: "Deprem tatbikatı", siteIds: [], uid: "demo-site_admin", name: roleLabel("site_admin", m.segment) });
        }}
      >
        Tatbikatı başlat
      </button>
    </div>
  );
}

function useSites(m: Membership) {
  const [sites, setSites] = useState<Site[]>([]);
  useEffect(() => {
    void getRepo().listSites(m.orgId, visibleSites(m)).then(setSites).catch(() => setSites([]));
  }, [m.orgId]); // eslint-disable-line react-hooks/exhaustive-deps
  return sites;
}

function useRoster(m: Membership) {
  const [roster, setRoster] = useState<RosterPerson[] | null>(null);
  useEffect(() => {
    if (!allowed(m, "nabiz.board")) return;
    void import("@/data/nabiz").then(({ listRoster }) => listRoster(m.orgId).then(setRoster).catch(() => setRoster(null)));
  }, [m.orgId]); // eslint-disable-line react-hooks/exhaustive-deps
  return roster;
}

function useResponses(orgId: string, eventId: string | undefined) {
  const [rs, setRs] = useState<NabizResponse[]>([]);
  useEffect(() => {
    if (!eventId) return;
    let off: (() => void) | undefined;
    void import("@/data/nabiz").then(({ watchResponses }) => (off = watchResponses(orgId, eventId, setRs)));
    return () => off?.();
  }, [orgId, eventId]);
  return rs;
}

function Nabiz({ m }: { m: Membership }) {
  const { demo } = useAuth();
  const live = useActiveNabiz(m);
  const sites = useSites(m);
  const roster = useRoster(m);
  const ev = live[0];
  const [toast, say] = useToast();
  const now = useNow();

  return (
    <>
      {toast}
      {ev ? (
        <>
          <header className={`${n.alert} ${ev.kind === "gercek" ? n.real : ""}`}>
            <span className={n.dot} aria-hidden="true" />
            <div className={n.alertMain}>
              <span className="label" style={{ color: "inherit", opacity: 0.8 }}>
                {ev.kind === "gercek" ? "GERÇEK OLAY" : "TATBİKAT"} · {time(ev.startedAt)} · {ev.startedByName}
              </span>
              <h1>{ev.title}</h1>
            </div>
            <div className={n.clock} aria-label="Başlangıçtan beri geçen süre">
              <span>geçen süre</span>
              <strong className="m">{mmss(now - new Date(ev.startedAt).getTime())}</strong>
            </div>
          </header>
          {allowed(m, "nabiz.board") && <Board m={m} ev={ev} sites={sites} roster={roster} now={now} say={say} />}
          {allowed(m, "nabiz.respond") && (allowed(m, "nabiz.board") ? <details className={n.ownBox}><summary>Kendi durumunu bildir</summary><Respond m={m} ev={ev} say={say} /></details> : <Respond m={m} ev={ev} say={say} />)}
          {allowed(m, "class.report") && m.classes.length > 0 && <ClassForm m={m} ev={ev} sites={sites} say={say} />}
          {allowed(m, "guardian.view") && m.segment !== "ev" && <GuardianView m={m} ev={ev} sites={sites} />}
          {m.segment === "ev" && !allowed(m, "nabiz.board") && <FamilyView m={m} ev={ev} />}
        </>
      ) : (
        <>
          <header className={s.head}>
            <span className="eyebrow">Nabız</span>
            <h1>Olay anında “kim güvende?” sorusunun cevabı.</h1>
            <p>
              Deprem, yangın ya da tatbikat başladığında herkesin ekranına tek soru düşer: Durumun ne? Cevaplar burada canlı akar; kimin yardıma
              ihtiyacı olduğu ve kimden haber alınamadığı ilk dakikalarda belli olur.
              {allowed(m, "guardian.view") && (m.segment === "okul" ? " Çocuğunun sınıf yoklaması girildiğinde burada göreceksin." : ` Yakınının ${TERMS[m.segment].group} yoklaması girildiğinde burada göreceksin.`)}
            </p>
          </header>
          <HowItWorks m={m} />
          {allowed(m, "nabiz.board") && <Readiness m={m} roster={roster} sites={sites} />}
          {allowed(m, "nabiz.start") && <StartForm m={m} sites={sites} say={say} />}
          {!allowed(m, "nabiz.start") && demo && <DemoStart m={m} />}
        </>
      )}
      {allowed(m, "nabiz.board") && <History m={m} roster={roster} sites={sites} />}
    </>
  );
}

function HowItWorks({ m }: { m: Membership }) {
  const t = TERMS[m.segment];
  return (
    <section className={n.how} aria-label="Nabız nasıl çalışır">
      <div><span>1</span><b>Başlat</b><p>{t.admin} olayı ya da tatbikatı başlatır. Uygulamayı açan herkesin ekranında uyarı çıkar.</p></div>
      <div><span>2</span><b>Bildir</b><p>Herkes tek dokunuşla durumunu ve yerini bildirir.{m.segment !== "ev" ? ` ${t.leader} ${t.group} yoklamasını girer.` : ""}</p></div>
      <div><span>3</span><b>Ulaş</b><p>{t.admin} yardım isteyenleri ve cevap vermeyenleri isim isim görür, önce onlara ulaşır.</p></div>
      <div><span>4</span><b>Raporla</b><p>Olay bitince süre, cevap oranı ve aksaklıklar rapor olarak kalır.</p></div>
    </section>
  );
}

function Readiness({ m, roster, sites }: { m: Membership; roster: RosterPerson[] | null; sites: Site[] }) {
  const [tested, setTested] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (!sites.length) return;
    void Promise.all(sites.map((x) => getRepo().getEvidence({ orgId: m.orgId, siteId: x.id }).catch(() => ({}) as { nabizTestedAt?: string })))
      .then((evs) => setTested(evs.map((e) => e.nabizTestedAt).filter((x): x is string => !!x).sort().pop() ?? null));
  }, [m.orgId, sites]);
  const days = tested ? Math.floor((Date.now() - new Date(tested).getTime()) / 86_400_000) : null;
  const testOk = days !== null && days <= 365;
  const people = roster?.length ?? null;
  const items = [
    { ok: people !== null && people >= 2, title: people === null ? "Kişi listesi okunamadı" : `${people} kişi Nabız listesinde`, text: people !== null && people < 2 ? m.segment === "ev" ? "Herkesin cevap verebilmesi için aile üyelerini davet edin." : "Herkesin cevap verebilmesi için ekibi davet edin." : "Olayda bu kişilerden cevap beklenir; cevap vermeyen isim isim görünür.", href: allowed(m, "team.manage") ? "/ekip" : undefined, cta: m.segment === "ev" ? "Aileyi yönet" : "Ekibi yönet" },
    { ok: testOk, title: tested ? `Son deneme: ${dateTime(tested)}` : "Nabız hiç denenmedi", text: testOk ? "Yılda en az bir kez denemeye devam edin." : "Gerçek günde ilk kez denemeyin: aşağıdan bir tatbikat başlatın.", href: undefined, cta: "" },
    { ok: null, title: "Telefonlara ekleyin", text: "Herkes Risk Avcısı'nı telefonunun ana ekranına eklesin. Uygulama şimdilik telefona bildirim göndermez; olay başlayınca herkese kısa bir mesajla “Risk Avcısı'nı aç” deyin.", href: undefined, cta: "" },
  ];
  return (
    <section className="panel">
      <h2 className={s.h2}><Icon name="shield" size={20} />Nabız hazırlığı</h2>
      <ul className={n.ready}>
        {items.map((x) => (
          <li key={x.title}>
            <span className={x.ok === null ? n.rInfo : x.ok ? n.rOk : n.rBad} aria-hidden="true">{x.ok === null ? "i" : x.ok ? "✓" : "!"}</span>
            <span><b>{x.title}</b><small>{x.text}</small></span>
            {x.href && <Link href={x.href} className="btn btn-sm">{x.cta}</Link>}
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- herkes: durum bildirimi

function Respond({ m, ev, say }: { m: Membership; ev: NabizEvent; say: (t: string) => void }) {
  const [mine, setMine] = useState<NabizResponse | null>(null);
  const [status, setStatus] = useState<NabizStatus | null>(null);
  const [place, setPlace] = useState("");
  const [needs, setNeeds] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState(false);
  const online = useOnline();
  useEffect(() => {
    let off: (() => void) | undefined;
    void import("@/data/nabiz").then(({ watchMine }) => {
      off = watchMine(m.orgId, ev.id, m.uid, (r) => {
        setMine(r);
        if (r) { setStatus(r.status); setPlace(r.place ?? ""); setNeeds(r.needs ?? []); setNote(r.note ?? ""); }
      });
    });
    return () => off?.();
  }, [m.orgId, m.uid, ev.id]);

  async function send(st: NabizStatus, extra?: { place?: string; needs?: string[]; note?: string }) {
    const p = extra?.place ?? place, nd = extra?.needs ?? needs, nt = extra?.note ?? note;
    const { respond } = await import("@/data/nabiz");
    respond(m.orgId, ev.id, { uid: m.uid, name: m.name, role: m.role, status: st, note: nt.trim() || undefined, siteIds: m.siteIds, place: p || undefined, needs: st === "guvende" ? [] : nd }).catch(() =>
      say("Durumun gönderilemedi. Bağlantını kontrol edip tekrar gönder."),
    );
    setMine({ uid: m.uid, name: m.name, role: m.role, status: st, at: new Date().toISOString(), siteIds: m.siteIds, place: p || undefined, needs: nd });
    say(st === "guvende" ? "Güvende olduğun bildirildi" : (m.segment === "ev" ? "Durumun aileye bildirildi" : "Durumun yöneticilere bildirildi"));
  }

  const pick = (st: NabizStatus) => {
    setStatus(st);
    setEditing(true);
    // İlk dokunuşta hemen gönder: ayrıntılar sonra eklenebilir.
    void send(st);
  };
  const shown = mine && !editing;
  const cur = status ?? mine?.status ?? null;

  return (
    <section className={n.respond}>
      {shown ? (
        <div className={`${n.done} ${mine.status === "guvende" ? n.doneOk : n.doneHelp}`}>
          <span className={n.doneIcon} aria-hidden="true">{mine.status === "guvende" ? "✓" : "!"}</span>
          <div>
            <h2>{mine.status === "guvende" ? "Güvende olduğun bildirildi" : mine.status === "yardim" ? "Yardım isteğin iletildi" : "Mahsur olduğun iletildi"}</h2>
            <p>{time(mine.at)}{mine.place ? ` · ${mine.place}` : ""}{mine.needs?.length ? ` · ${mine.needs.join(", ")}` : ""}</p>
            <p className={n.sync}>{online ? (m.segment === "ev" ? "Ailenin ekranına ulaştı." : "Yöneticilerin ekranına ulaştı.") : "Bağlantı yok: telefonunda bekliyor, bağlantı gelince kendiliğinden gönderilecek."}</p>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => setEditing(true)}>Güncelle</button>
        </div>
      ) : (
        <>
          <h2>{mine ? "Durumunu güncelle" : "Durumun ne?"}</h2>
          <div className={n.buttons}>
            {STATUS.map((x) => (
              <button key={x.id} type="button" className={`${n.big} ${x.cls} ${cur === x.id ? n.chosen : ""}`} onClick={() => pick(x.id)} aria-pressed={cur === x.id}>
                <span className={n.bigIcon} aria-hidden="true">{x.icon}</span>
                <span className={n.bigText}><b>{x.label}</b><small>{x.sub}</small></span>
              </button>
            ))}
          </div>
          {cur && (
            <div className={n.details}>
              <p className={n.sent}>✓ “{LABEL[cur]}” gönderildi. İstersen ayrıntı ekle:</p>
              <div className={n.field}>
                <span>Neredesin?</span>
                <div className={n.chips}>
                  {PLACES(m.segment).map((p) => <button key={p} type="button" aria-pressed={place === p} onClick={() => setPlace(place === p ? "" : p)}>{p}</button>)}
                </div>
              </div>
              {cur !== "guvende" && (
                <div className={n.field}>
                  <span>Ne lazım?</span>
                  <div className={n.chips}>
                    {NEEDS(m.segment).map((x) => <button key={x} type="button" aria-pressed={needs.includes(x)} onClick={() => setNeeds(needs.includes(x) ? needs.filter((y) => y !== x) : [...needs, x])}>{x}</button>)}
                  </div>
                </div>
              )}
              <label className={n.field}>
                <span>Not {cur === "guvende" ? "(isteğe bağlı)" : "(yerini tarif et)"}</span>
                <input className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder={cur === "guvende" ? "Ör. 3-B sınıfıyla bahçedeyim" : "Ör. B blok 2. kat merdiven boşluğu"} />
              </label>
              <div className={s.actions}>
                <button type="button" className="btn btn-signal" onClick={() => { void send(cur); setEditing(false); }}>Ayrıntıları gönder</button>
                {mine && <button type="button" className="btn" onClick={() => setEditing(false)}>Tamam</button>}
              </div>
            </div>
          )}
        </>
      )}
      {cur && (
        <div className={`${n.tips} ${cur !== "guvende" ? n.tipsHot : ""}`}>
          <b>{cur === "guvende" ? "Şimdi ne yapmalı?" : "Yardım gelene kadar"}</b>
          <ul>{TIPS[cur].map((t) => <li key={t}>{m.segment === "ev" ? t.replace("Toplanma alanından ayrılma, sayım bitene kadar bekle.", "Buluşma yerinden ayrılma, herkes haber verene kadar bekle.") : t}</li>)}</ul>
          {cur !== "guvende" && <a href="tel:112" className={`btn btn-signal ${n.call}`}>📞 112&apos;yi ara</a>}
        </div>
      )}
      <p className={s.hint}>{m.segment === "ev" ? "Cevabını ailedeki herkes görür." : `Cevabın yalnızca ${TERMS[m.segment].org} yöneticilerine gider.`} İnternet yoksa bağlantı gelince gönderilir.</p>
    </section>
  );
}

// ---------------------------------------------------------------- grup sorumlusu yoklaması

function ClassForm({ m, ev, sites, say }: { m: Membership; ev: NabizEvent; sites: Site[]; say: (t: string) => void }) {
  const mySites = sites.filter((x) => m.siteIds.length === 0 || m.siteIds.includes(x.id));
  const [cls, setCls] = useState(m.classes[0] ?? "");
  const [siteId, setSiteId] = useState("");
  const [present, setPresent] = useState("");
  const [total, setTotal] = useState("");
  const [pickup, setPickup] = useState("");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!siteId && mySites[0]) setSiteId(mySites[0].id);
  }, [mySites, siteId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = Number(present), t = Number(total);
    if (!Number.isInteger(p) || !Number.isInteger(t) || t <= 0 || p < 0 || p > t) return setErr("Sayılar hatalı: mevcut, toplamdan büyük olamaz.");
    if (!siteId) return setErr(`${TERMS[m.segment].Site} seç.`);
    setErr(null);
    const { reportClass } = await import("@/data/nabiz");
    reportClass(m.orgId, ev.id, { siteId, className: cls, present: p, total: t, pickup: pickup.trim() || undefined, teacher: m.name }).catch(() =>
      say("Yoklama gönderilemedi. Tekrar dene."),
    );
    say(`${cls} yoklaması gönderildi`);
  }

  return (
    <section className="panel">
      <h2 className={s.h2}><Icon name="team" size={20} />{TERMS[m.segment].Group} yoklaması</h2>
      <form className={s.form} onSubmit={submit}>
        <div className={s.formRow}>
          <label className="field"><span>{TERMS[m.segment].Group}</span>
            <select className="input" value={cls} onChange={(e) => setCls(e.target.value)}>{m.classes.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          {mySites.length > 1 && (
            <label className="field"><span>{TERMS[m.segment].Site}</span>
              <select className="input" value={siteId} onChange={(e) => setSiteId(e.target.value)}>{mySites.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
            </label>
          )}
        </div>
        <div className={s.formRow}>
          <label className="field"><span>Toplanma alanında</span><input className="input" inputMode="numeric" value={present} onChange={(e) => setPresent(e.target.value.replace(/\D/g, ""))} placeholder="24" /></label>
          <label className="field"><span>{TERMS[m.segment].Group} mevcudu</span><input className="input" inputMode="numeric" value={total} onChange={(e) => setTotal(e.target.value.replace(/\D/g, ""))} placeholder="24" /></label>
        </div>
        <label className="field"><span>{TERMS[m.segment].pickup} (isteğe bağlı)</span><input className="input" value={pickup} onChange={(e) => setPickup(e.target.value)} placeholder="Ör. Kapı B" /></label>
        {err && <p className={s.err} role="alert">{err}</p>}
        <div className={s.actions}><button type="submit" className="btn btn-signal">Yoklamayı gönder</button></div>
      </form>
    </section>
  );
}

function GuardianView({ m, ev, sites }: { m: Membership; ev: NabizEvent; sites: Site[] }) {
  const [reports, setReports] = useState<ClassReport[] | null>(null);
  useEffect(() => {
    let off: (() => void) | undefined;
    void import("@/data/nabiz").then(({ watchClasses }) => (off = watchClasses(m.orgId, ev.id, setReports)));
    return () => off?.();
  }, [m.orgId, ev.id]);
  const mine = (reports ?? []).filter((r) => m.classes.includes(r.className) && (m.siteIds.length === 0 || m.siteIds.includes(r.siteId)));
  const siteName = (id: string) => sites.find((x) => x.id === id)?.name ?? "";

  if (m.classes.length === 0) return null;
  return (
    <section className={n.guardian}>
      {m.classes.map((c) => {
        const r = mine.find((x) => x.className === c);
        return r ? (
          <div key={c} className={n.gCard}>
            <span className={r.present === r.total ? n.gOk : n.gWarn} aria-hidden="true" />
            <span className="label">{siteName(r.siteId)} · {c} · {time(r.at)}</span>
            <h2>{r.present === r.total ? `${c}: herkes güvende.` : `${c}: ${r.present}/${r.total} toplanma alanında.`}</h2>
            <p>Yoklama <span className="m">{r.present}/{r.total}</span> · {TERMS[m.segment].leader}: {r.teacher}</p>
            {r.pickup && <p className={n.pickup}>{TERMS[m.segment].pickup}: <b>{r.pickup}</b>.{m.segment === "okul" ? " Kimliğinizle gelin." : ""}</p>}
            <p className={s.hint}>{TERMS[m.segment].noCall}</p>
          </div>
        ) : (
          <div key={c} className={n.gCard}>
            <span className={n.gWait} aria-hidden="true" />
            <span className="label">{c}</span>
            <h2>{c}: yoklama bekleniyor.</h2>
            <p className={s.hint}>{TERMS[m.segment].leader} yoklamayı girdiği an burada göreceksin. Sayfa kendiliğinden güncellenir.</p>
          </div>
        );
      })}
    </section>
  );
}

/** Evde herkes ailenin durumunu görür: kim iyi, kimin yardıma ihtiyacı var. */
function FamilyView({ m, ev }: { m: Membership; ev: NabizEvent }) {
  const rs = useResponses(m.orgId, ev.id);
  const now = useNow(5000);
  const order: Record<NabizStatus, number> = { mahsur: 0, yardim: 1, guvende: 2 };
  return (
    <section className="panel">
      <h2 className={s.h2}>Ailenin durumu <span className={s.count}>{rs.length}</span></h2>
      {rs.length === 0 ? (
        <p className={s.hint}>Henüz kimse durumunu bildirmedi. Cevaplar geldikçe burada görünür.</p>
      ) : (
        <ul className={n.feed}>
          {[...rs].sort((a, b) => order[a.status] - order[b.status]).map((r) => <PersonRow key={r.uid} r={r} now={now} />)}
        </ul>
      )}
      <p className={s.hint} style={{ marginTop: 10 }}>{TERMS.ev.noCall}</p>
    </section>
  );
}

function PersonRow({ r, now, extra, asDiv }: { r: NabizResponse; now: number; extra?: string; asDiv?: boolean }) {
  const Tag = asDiv ? "div" : "li";
  return (
    <Tag className={`${n.personRow} ${n[`row_${r.status}`]}`}>
      <span className={n.badge}>{LABEL[r.status]}</span>
      <span className={n.rowMain}>
        <b>{r.name}</b>
        <span>{[extra, r.place, ago(r.at, now)].filter(Boolean).join(" · ")}</span>
        {r.needs && r.needs.length > 0 && <span className={n.needs}>{r.needs.map((x) => <i key={x}>{x}</i>)}</span>}
        {r.note && <span className={n.note}>“{r.note}”</span>}
      </span>
    </Tag>
  );
}

// ---------------------------------------------------------------- yönetici paneli

function Ring({ value, total }: { value: number; total: number | null }) {
  const pct = total ? Math.min(100, Math.round((value / total) * 100)) : 0;
  const r = 46, c = 2 * Math.PI * r;
  return (
    <svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label={`Cevap oranı yüzde ${pct}`}>
      <circle cx="56" cy="56" r={r} fill="none" stroke="var(--rule-2)" strokeWidth="10" />
      <circle cx="56" cy="56" r={r} fill="none" stroke={pct >= 90 ? "#3fb27f" : pct >= 60 ? "#e2c044" : "var(--signal)"} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} transform="rotate(-90 56 56)" style={{ transition: "stroke-dasharray .6s" }} />
      <text x="56" y="54" textAnchor="middle" fontSize="26" fontWeight="700" fill="var(--ink)">%{pct}</text>
      <text x="56" y="74" textAnchor="middle" fontSize="11" fill="var(--muted-2)">cevap verdi</text>
    </svg>
  );
}

const HANDLED_KEY = (eid: string) => `ra.nabiz.handled.${eid}`;

function Board({ m, ev, sites, roster, now, say }: { m: Membership; ev: NabizEvent; sites: Site[]; roster: RosterPerson[] | null; now: number; say: (t: string) => void }) {
  const rs = useResponses(m.orgId, ev.id);
  const [classes, setClasses] = useState<ClassReport[]>([]);
  const [confirm, setConfirm] = useState(false);
  const [handled, setHandled] = useState<string[]>([]);
  const [tab, setTab] = useState<"oncelik" | "bekleyen" | "akis">("oncelik");
  useEffect(() => {
    let off: (() => void) | undefined;
    void import("@/data/nabiz").then(({ watchClasses }) => (off = watchClasses(m.orgId, ev.id, setClasses)));
    try { setHandled(JSON.parse(localStorage.getItem(HANDLED_KEY(ev.id)) ?? "[]")); } catch { /* yok */ }
    return () => off?.();
  }, [m.orgId, ev.id]);
  const toggleHandled = (uid: string) => {
    const next = handled.includes(uid) ? handled.filter((x) => x !== uid) : [...handled, uid];
    setHandled(next);
    try { localStorage.setItem(HANDLED_KEY(ev.id), JSON.stringify(next)); } catch { /* yok */ }
  };

  const siteName = (id: string) => sites.find((x) => x.id === id)?.name ?? "";
  const scope = (p: { siteIds: string[] }) => ev.siteIds.length === 0 || p.siteIds.length === 0 || p.siteIds.some((x) => ev.siteIds.includes(x));
  const expected = roster ? roster.filter(scope) : null;
  const responded = new Set(rs.map((r) => r.uid));
  const waiting = expected ? expected.filter((p) => !responded.has(p.uid)) : null;
  const counts = { guvende: 0, yardim: 0, mahsur: 0 };
  for (const r of rs) counts[r.status]++;
  const total = expected ? Math.max(expected.length, rs.length) : null;
  const urgent = rs.filter((r) => r.status !== "guvende").sort((a, b) => (a.status === "mahsur" ? 0 : 1) - (b.status === "mahsur" ? 0 : 1) || a.at.localeCompare(b.at));
  const openUrgent = urgent.filter((r) => !handled.includes(r.uid)).length;
  const groupTotals = classes.reduce((a, c) => ({ p: a.p + c.present, t: a.t + c.total }), { p: 0, t: 0 });

  async function end() {
    const { endEvent } = await import("@/data/nabiz");
    await endEvent(m.orgId, ev.id);
    if (ev.kind === "tatbikat") {
      const targets = ev.siteIds.length ? ev.siteIds : sites.map((x) => x.id);
      const repo = getRepo();
      await Promise.all(
        targets.map(async (siteId) => {
          const ref = { orgId: m.orgId, siteId };
          const evd = await repo.getEvidence(ref).catch(() => ({}));
          await repo.setEvidence(ref, { ...evd, nabizTestedAt: new Date().toISOString() }).catch(() => undefined);
        }),
      );
    }
    say("Olay bitirildi. Raporu Geçmiş bölümünde bulabilirsin.");
  }

  return (
    <>
      <section className={n.top}>
        <div className={n.ringBox}>
          <Ring value={rs.length} total={total} />
          <div>
            <b className="m">{rs.length}{total !== null ? ` / ${total}` : ""}</b>
            <span>kişi cevap verdi</span>
          </div>
        </div>
        <div className={`${n.kpi} ${n.kSafe}`}><span>Güvende</span><strong className="m">{counts.guvende}</strong></div>
        <div className={`${n.kpi} ${counts.yardim ? n.kHot : ""}`}><span>Yardım lazım</span><strong className="m">{counts.yardim}</strong></div>
        <div className={`${n.kpi} ${counts.mahsur ? n.kHot : ""}`}><span>Mahsur</span><strong className="m">{counts.mahsur}</strong></div>
        <div className={`${n.kpi} ${waiting && waiting.length ? n.kWarn : ""}`}><span>Haber yok</span><strong className="m">{waiting ? waiting.length : "—"}</strong></div>
      </section>

      <div className={n.boardGrid}>
        <section className="panel">
          <div className={n.tabs} role="tablist">
            <button type="button" role="tab" aria-selected={tab === "oncelik"} onClick={() => setTab("oncelik")}>Önce bunlar {openUrgent > 0 && <i className={n.tabHot}>{openUrgent}</i>}</button>
            <button type="button" role="tab" aria-selected={tab === "bekleyen"} onClick={() => setTab("bekleyen")}>Haber alınamayan {waiting && waiting.length > 0 && <i>{waiting.length}</i>}</button>
            <button type="button" role="tab" aria-selected={tab === "akis"} onClick={() => setTab("akis")}>Canlı akış <i>{rs.length}</i></button>
          </div>

          {tab === "oncelik" && (urgent.length === 0 ? (
            <p className={n.allGood}>Şu an yardım isteyen ya da mahsur kalan yok.</p>
          ) : (
            <ul className={n.feed}>
              {urgent.map((r) => (
                <li key={r.uid} className={`${n.urgentItem} ${handled.includes(r.uid) ? n.handled : ""}`}>
                  <PersonRow asDiv r={r} now={now} extra={[roleLabel(r.role, m.segment), r.siteIds.map(siteName).filter(Boolean).join(", ")].filter(Boolean).join(" · ")} />
                  <button type="button" className="btn btn-sm" onClick={() => toggleHandled(r.uid)}>{handled.includes(r.uid) ? "✓ İlgileniliyor" : "İlgileniyorum"}</button>
                </li>
              ))}
            </ul>
          ))}

          {tab === "bekleyen" && (waiting === null ? (
            <p className={s.hint}>Kişi listesi okunamadı. {TERMS[m.segment].Team} ekranından kişilerin kayıtlı olduğunu kontrol edin.</p>
          ) : waiting.length === 0 ? (
            <p className={n.allGood}>Listede herkesten haber alındı.</p>
          ) : (
            <>
              <p className={s.hint}>Bu kişiler henüz durum bildirmedi. Telefonla ya da {TERMS[m.segment].leader.toLocaleLowerCase("tr")} aracılığıyla ulaşın.</p>
              <ul className={n.waitList}>
                {waiting.map((p) => (
                  <li key={p.uid}>
                    <span className={n.wDot} aria-hidden="true" />
                    <b>{p.name}</b>
                    <span>{roleLabel(p.role, m.segment)}{p.siteIds.length ? ` · ${p.siteIds.map(siteName).filter(Boolean).join(", ")}` : ""}{p.classes.length ? ` · ${p.classes.join(", ")}` : ""}</span>
                  </li>
                ))}
              </ul>
            </>
          ))}

          {tab === "akis" && (rs.length === 0 ? <p className={s.hint}>Cevaplar geldikçe burada akacak.</p> : (
            <ul className={n.feed}>
              {[...rs].sort((a, b) => b.at.localeCompare(a.at)).map((r) => <PersonRow key={r.uid} r={r} now={now} extra={r.siteIds.map(siteName).filter(Boolean).join(", ")} />)}
            </ul>
          ))}
        </section>

        {usesGroups(m.segment) && (
        <section className="panel">
          <h2 className={s.h2}>{TERMS[m.segment].Group} yoklamaları <span className={s.count}>{classes.length}</span></h2>
          {classes.length === 0 ? (
            <p className={s.hint}>Henüz {TERMS[m.segment].group} yoklaması girilmedi. {TERMS[m.segment].leader} kendi ekranından girer.</p>
          ) : (
            <>
              <p className={n.groupSum}><b className="m">{groupTotals.p}/{groupTotals.t}</b> kişi toplanma alanında{groupTotals.t > groupTotals.p ? <> · <b className="signal">{groupTotals.t - groupTotals.p} eksik</b></> : " · eksik yok"}</p>
              <ul className={n.groups}>
                {[...classes].sort((a, b) => (a.present === a.total ? 1 : 0) - (b.present === b.total ? 1 : 0) || a.className.localeCompare(b.className, "tr")).map((c) => (
                  <li key={c.id}>
                    <div className={n.gTop}><b>{c.className}</b><span className={`m ${c.present === c.total ? "ok" : "signal"}`}>{c.present}/{c.total}</span></div>
                    <span className={n.gBar}><span style={{ width: `${(c.present / c.total) * 100}%`, background: c.present === c.total ? "#3fb27f" : "var(--signal)" }} /></span>
                    <small>{[siteName(c.siteId), c.pickup, time(c.at)].filter(Boolean).join(" · ")}</small>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
        )}
      </div>

      {allowed(m, "nabiz.start") && (
        <section className="panel">
          <h2 className={s.h2}>Olayı bitir</h2>
          <p className={s.hint} style={{ marginBottom: 12 }}>
            {waiting && waiting.length > 0 ? `${waiting.length} kişiden hâlâ haber yok. ` : ""}
            {ev.kind === "tatbikat"
              ? `Tatbikat bitince ilgili ${TERMS[m.segment].sites} için “Nabız test edildi” kaydı düşer ve Geçmiş'te rapor oluşur.`
              : "Herkesin durumu netleşince olayı bitir. Rapor Geçmiş bölümünde kalır."}
          </p>
          {confirm ? (
            <div className={s.actions}>
              <button type="button" className="btn btn-signal" onClick={end}>Evet, bitir</button>
              <button type="button" className="btn" onClick={() => setConfirm(false)}>Vazgeç</button>
            </div>
          ) : (
            <button type="button" className="btn" onClick={() => setConfirm(true)}>Olayı bitir</button>
          )}
        </section>
      )}
    </>
  );
}

// ---------------------------------------------------------------- başlatma

function StartForm({ m, sites, say }: { m: Membership; sites: Site[]; say: (t: string) => void }) {
  const t = TERMS[m.segment];
  const mySites = sites.filter((x) => m.role === "org_admin" || m.siteIds.includes(x.id));
  const [kind, setKind] = useState<NabizKind>("tatbikat");
  const [title, setTitle] = useState("Deprem tatbikatı");
  const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const presets = kind === "tatbikat" ? ["Deprem tatbikatı", "Yangın tatbikatı", "Tahliye tatbikatı"] : ["Deprem", "Yangın", "Tahliye", "Gaz kaçağı", "Sel"];

  useEffect(() => {
    setTitle(kind === "tatbikat" ? "Deprem tatbikatı" : "Deprem");
    setSure(false);
  }, [kind]);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 2) return setErr("Olaya kısa bir ad ver.");
    if (kind === "gercek" && !sure) return setSure(true);
    const siteIds = m.role === "org_admin" ? chosen : chosen.length ? chosen : mySites.map((x) => x.id);
    setBusy(true);
    setErr(null);
    try {
      const { startEvent } = await import("@/data/nabiz");
      await startEvent(m.orgId, { kind, title: title.trim(), siteIds, uid: m.uid, name: m.name });
      say(kind === "tatbikat" ? "Tatbikat başladı" : "Olay bildirildi");
    } catch {
      setErr("Başlatılamadı. Yetkini ve bağlantını kontrol et.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <h2 className={s.h2}><Icon name="pulse" size={20} />Nabız başlat</h2>
      <form className={s.form} onSubmit={start}>
        <div className={n.kinds} role="radiogroup" aria-label="Olay türü">
          <button type="button" role="radio" aria-checked={kind === "tatbikat"} className={kind === "tatbikat" ? n.kOn : ""} onClick={() => setKind("tatbikat")}>
            <b>Tatbikat</b><span>Deneme. Ekranlarda tatbikat uyarısı çıkar, bitince “Nabız test edildi” kaydı ve rapor oluşur.</span>
          </button>
          <button type="button" role="radio" aria-checked={kind === "gercek"} className={`${kind === "gercek" ? n.kOnReal : ""}`} onClick={() => setKind("gercek")}>
            <b>Gerçek olay</b><span>Deprem, yangın, tahliye. Herkesin ekranı kırmızıya döner.</span>
          </button>
        </div>
        <div className="field">
          <span>Olay</span>
          <div className={n.chips}>
            {presets.map((p) => <button key={p} type="button" aria-pressed={title === p} onClick={() => setTitle(p)}>{p}</button>)}
          </div>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} aria-label="Olay adı" />
        </div>
        {mySites.length > 1 && (
          <div className="field">
            <span>{t.Sites} {m.role === "org_admin" ? `(seçmezsen tüm ${t.org})` : ""}</span>
            <div className={s.checks}>
              {mySites.map((x) => (
                <label key={x.id}>
                  <input type="checkbox" checked={chosen.includes(x.id)} onChange={(e) => setChosen(e.target.checked ? [...chosen, x.id] : chosen.filter((i) => i !== x.id))} />
                  {x.name}
                </label>
              ))}
            </div>
          </div>
        )}
        {sure && <p className={n.sure}>Bu bir <b>gerçek olay</b> bildirimi. Herkesin ekranında acil durum uyarısı çıkacak. Gerçek bir tehlike varsa önce 112&apos;yi arayın. Emin misiniz?</p>}
        {err && <p className={s.err} role="alert">{err}</p>}
        <div className={s.actions}>
          <button type="submit" className={`btn ${kind === "gercek" ? "btn-signal" : "btn-ink"}`} disabled={busy}>
            {busy ? "Başlatılıyor…" : kind === "gercek" ? (sure ? "Evet, gerçek olayı bildir" : "Gerçek olayı bildir") : "Tatbikatı başlat"}
          </button>
          {sure && <button type="button" className="btn" onClick={() => setSure(false)}>Vazgeç</button>}
        </div>
      </form>
    </section>
  );
}

// ---------------------------------------------------------------- geçmiş ve rapor

function History({ m, roster, sites }: { m: Membership; roster: RosterPerson[] | null; sites: Site[] }) {
  const [evs, setEvs] = useState<NabizEvent[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    let off: (() => void) | undefined;
    void import("@/data/nabiz").then(({ watchRecent }) => (off = watchRecent(m.orgId, setEvs)));
    return () => off?.();
  }, [m.orgId]);
  const past = evs.filter((e) => !e.active);
  if (past.length === 0) return null;
  return (
    <section className="panel">
      <h2 className={s.h2}><Icon name="clock" size={20} />Geçmiş ve raporlar</h2>
      <ul className={s.list}>
        {past.map((e) => (
          <li key={e.id} className={n.histItem}>
            <button type="button" className={n.histBtn} onClick={() => setOpen(open === e.id ? null : e.id)} aria-expanded={open === e.id}>
              <span className={`chip ${e.kind === "gercek" ? "sig" : ""}`}>{e.kind === "gercek" ? "Gerçek" : "Tatbikat"}</span>
              <span className={s.itemMain}><b>{e.title}</b><span>{dateTime(e.startedAt)} – {time(e.endedAt)} · {e.startedByName}</span></span>
              <span className={n.histCta}>{open === e.id ? "Kapat" : "Raporu gör"}</span>
            </button>
            {open === e.id && <Report m={m} ev={e} roster={roster} sites={sites} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Report({ m, ev, roster, sites }: { m: Membership; ev: NabizEvent; roster: RosterPerson[] | null; sites: Site[] }) {
  const rs = useResponses(m.orgId, ev.id);
  const [classes, setClasses] = useState<ClassReport[]>([]);
  useEffect(() => {
    let off: (() => void) | undefined;
    void import("@/data/nabiz").then(({ watchClasses }) => (off = watchClasses(m.orgId, ev.id, setClasses)));
    return () => off?.();
  }, [m.orgId, ev.id]);
  const r = useMemo(() => {
    const t0 = new Date(ev.startedAt).getTime();
    const end = ev.endedAt ? new Date(ev.endedAt).getTime() : Date.now();
    const scope = (p: { siteIds: string[] }) => ev.siteIds.length === 0 || p.siteIds.length === 0 || p.siteIds.some((x) => ev.siteIds.includes(x));
    const expected = roster ? roster.filter(scope) : null;
    const total = expected ? Math.max(expected.length, rs.length) : rs.length;
    const times = rs.map((x) => new Date(x.at).getTime() - t0).filter((x) => x >= 0).sort((a, b) => a - b);
    const at = (p: number) => {
      const need = Math.ceil(total * p);
      return need > 0 && times.length >= need ? times[need - 1] : null;
    };
    const missing = expected ? expected.filter((p) => !rs.some((x) => x.uid === p.uid)) : [];
    return { duration: end - t0, total, rate: total ? Math.round((rs.length / total) * 100) : 0, t50: at(0.5), t90: at(0.9), last: times.length ? times[times.length - 1] : null, help: rs.filter((x) => x.status !== "guvende"), missing };
  }, [rs, roster, ev]);
  const siteName = (id: string) => sites.find((x) => x.id === id)?.name ?? "";
  const groupMissing = classes.filter((c) => c.present < c.total);
  const lessons: string[] = [];
  if (r.rate < 90) lessons.push(`Cevap oranı %${r.rate}: kişilerin uygulamayı telefonuna eklediğinden ve giriş yaptığından emin olun.`);
  if (r.t90 === null || (r.t90 ?? 0) > 5 * 60_000) lessons.push("Herkesin %90'ından haber almak 5 dakikadan uzun sürdü ya da hiç ulaşılamadı: yoklama sorumlularını ve alternatif haberleşmeyi gözden geçirin.");
  if (groupMissing.length) lessons.push(`${groupMissing.length} ${TERMS[m.segment].group} yoklamasında eksik vardı: eksiklerin nerede olduğu tatbikat değerlendirmesinde konuşulmalı.`);
  if (r.help.length) lessons.push(`${r.help.length} kişi yardım istedi ya da mahsur kaldı: bu yerler bina modelinde ve Eylemler'de kontrol edilmeli.`);
  if (!lessons.length) lessons.push("Nabız beklendiği gibi çalıştı. Bir sonraki tatbikatta habersiz deneme yapılabilir.");

  return (
    <div className={n.report}>
      <div className={n.repStats}>
        <div><span>Süre</span><b className="m">{mmss(r.duration)}</b></div>
        <div><span>Cevap oranı</span><b className="m">%{r.rate}</b><small>{rs.length}/{r.total}</small></div>
        <div><span>%50'ye ulaşma</span><b className="m">{r.t50 !== null ? mmss(r.t50) : "—"}</b></div>
        <div><span>%90'a ulaşma</span><b className="m">{r.t90 !== null ? mmss(r.t90) : "ulaşılamadı"}</b></div>
        <div><span>Yardım / mahsur</span><b className={`m ${r.help.length ? "signal" : ""}`}>{r.help.length}</b></div>
      </div>
      {r.help.length > 0 && (
        <div><b>Yardım isteyenler</b><ul className={n.repList}>{r.help.map((x) => <li key={x.uid}>{x.name} · {LABEL[x.status]}{x.place ? ` · ${x.place}` : ""}{x.note ? ` · “${x.note}”` : ""}</li>)}</ul></div>
      )}
      {r.missing.length > 0 && (
        <div><b>Haber alınamayanlar ({r.missing.length})</b><ul className={n.repList}>{r.missing.map((x) => <li key={x.uid}>{x.name}{x.siteIds.length ? ` · ${x.siteIds.map(siteName).filter(Boolean).join(", ")}` : ""}</li>)}</ul></div>
      )}
      {classes.length > 0 && (
        <div><b>{TERMS[m.segment].Group} yoklamaları</b><ul className={n.repList}>{classes.map((c) => <li key={c.id}>{c.className}: {c.present}/{c.total}{c.pickup ? ` · ${c.pickup}` : ""}</li>)}</ul></div>
      )}
      <div className={n.lessons}><b>Değerlendirme</b><ul>{lessons.map((l) => <li key={l}>{l}</li>)}</ul></div>
      <div className={s.actions}><button type="button" className="btn btn-sm" onClick={() => window.print()}>Yazdır / PDF</button></div>
    </div>
  );
}
