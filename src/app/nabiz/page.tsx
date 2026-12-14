"use client";

import { useEffect, useMemo, useState } from "react";
import { roleLabel, TERMS } from "@/core/terms";
import type { ClassReport, NabizEvent, NabizKind, NabizResponse, NabizStatus, Site } from "@/core/types";
import { getRepo } from "@/data";
import { visibleSites, type Membership } from "@/data/firebase-repo";
import Shell, { useActiveNabiz, useToast } from "@/components/Shell";
import Icon from "@/components/Icon";
import { allowed, useAuth } from "@/components/AuthProvider";
import s from "../app.module.css";
import n from "./nabiz.module.css";
import { PageHelp } from "@/components/Guide";

const time = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) : "—");
const dateTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
const STATUS: { id: NabizStatus; label: string; cls: string }[] = [
  { id: "guvende", label: "Güvendeyim", cls: n.safe },
  { id: "yardim", label: "Yardım lazım", cls: n.help },
  { id: "mahsur", label: "Mahsur kaldım", cls: n.trap },
];

export default function NabizPage() {
  return <Shell active="nabiz">{(m) => <Nabiz m={m} />}</Shell>;
}

/** Tanıtımda her rol, tatbikatı kendisi başlatıp ekranın nasıl değiştiğini görebilir. */
function DemoStart({ m }: { m: Membership }) {
  return (
    <div className={s.empty} style={{ marginTop: 16, textAlign: "left", display: "flex", flexDirection: "column", gap: 6 }}>
      <b>Tanıtım: bir tatbikat başlat</b>
      Gerçekte tatbikatı yönetici başlatır. Burada bu rolün ekranının deprem anında nasıl göründüğünü görmek için başlatabilirsin.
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

function Nabiz({ m }: { m: Membership }) {
  const { demo } = useAuth();
  const live = useActiveNabiz(m);
  const sites = useSites(m);
  const ev = live[0];
  const [toast, say] = useToast();

  return (
    <>
      {toast}
      {ev ? (
        <>
          <header className={`${n.alert} ${ev.kind === "gercek" ? n.real : ""}`}>
            <span className={n.dot} aria-hidden="true" />
            <div>
              <span className="label" style={{ color: "inherit", opacity: 0.8 }}>
                {ev.kind === "gercek" ? "Gerçek olay" : "Tatbikat"} · {time(ev.startedAt)} · {ev.startedByName}
              </span>
              <h1>{ev.title}</h1>
            </div>
          </header>
          {allowed(m, "nabiz.respond") && <Respond m={m} ev={ev} say={say} />}
          {allowed(m, "class.report") && m.classes.length > 0 && <ClassForm m={m} ev={ev} sites={sites} say={say} />}
          {allowed(m, "guardian.view") && m.segment !== "ev" && <GuardianView m={m} ev={ev} sites={sites} />}
          {m.segment === "ev" && !allowed(m, "nabiz.board") && <FamilyView m={m} ev={ev} />}
          {allowed(m, "nabiz.board") && <Board m={m} ev={ev} sites={sites} say={say} />}
        </>
      ) : (
        <>
          <header className={s.head}>
            <span className="eyebrow">Nabız</span>
            <h1>Şu an etkin olay yok.</h1>
            <p>
              Deprem ya da tatbikat başladığında herkesin ekranına tek soru düşer: Durumun ne? Cevaplar burada canlı akar.
              {allowed(m, "guardian.view") && (m.segment === "okul" ? " Çocuğunun sınıf yoklaması girildiğinde burada göreceksin." : ` Yakınının ${TERMS[m.segment].group} yoklaması girildiğinde burada göreceksin.`)}
            </p>
          </header>
          <PageHelp id="nabiz">
            <p>Nabız, olay anında <b>“kim güvende, kim yardıma muhtaç?”</b> sorusunu dakikalar içinde cevaplar.</p>
            <ol>
              <li>Yönetici bir olay ya da tatbikat başlatır.</li>
              <li>Herkesin telefonuna tek soru düşer; “Güvendeyim” ya da “Yardım lazım” der.{m.segment !== "ev" ? ` ${TERMS[m.segment].leader} kendi ${TERMS[m.segment].group} yoklamasını girer.` : ""}</li>
              <li>Yönetici kimin cevap vermediğini tek ekranda görür ve onu arar.</li>
            </ol>
            <p>Gerçek günde ilk kez denemeyin: türü <b>Tatbikat</b> seçip bir kez deneyin.</p>
          </PageHelp>
          {allowed(m, "nabiz.start") && <StartForm m={m} sites={sites} say={say} />}
          {!allowed(m, "nabiz.start") && demo && <DemoStart m={m} />}
        </>
      )}
      {allowed(m, "nabiz.board") && <History m={m} />}
    </>
  );
}

function Respond({ m, ev, say }: { m: Membership; ev: NabizEvent; say: (t: string) => void }) {
  const [mine, setMine] = useState<NabizResponse | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => {
    let off: (() => void) | undefined;
    void import("@/data/nabiz").then(({ watchMine }) => {
      off = watchMine(m.orgId, ev.id, m.uid, setMine);
    });
    return () => off?.();
  }, [m.orgId, m.uid, ev.id]);

  async function send(status: NabizStatus) {
    const { respond } = await import("@/data/nabiz");
    respond(m.orgId, ev.id, { uid: m.uid, name: m.name, role: m.role, status, note: note.trim() || undefined, siteIds: m.siteIds }).catch(() =>
      say("Durumun gönderilemedi. Bağlantını kontrol edip tekrar seç."),
    );
    setMine({ uid: m.uid, name: m.name, role: m.role, status, at: new Date().toISOString(), siteIds: m.siteIds });
    say(status === "guvende" ? "Güvende olduğun bildirildi" : "Durumun ekibe bildirildi");
  }

  return (
    <section className={n.respond}>
      <h2>{mine ? "Durumun bildirildi" : "Durumun ne?"}</h2>
      {mine && (
        <p className={n.mine}>
          <b>{STATUS.find((x) => x.id === mine.status)?.label}</b> · {time(mine.at)} · Değiştirmek için tekrar seç.
        </p>
      )}
      <div className={n.buttons}>
        {STATUS.map((x) => (
          <button key={x.id} type="button" className={`${n.big} ${x.cls} ${mine?.status === x.id ? n.chosen : ""}`} onClick={() => send(x.id)}>
            {x.label}
            {mine?.status === x.id && <Icon name="check" size={22} />}
          </button>
        ))}
      </div>
      <label className="field">
        <span>Not (isteğe bağlı): nerede olduğun, ne gerektiği</span>
        <input className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Ör. 2. kat merdiven boşluğu, ayağım yaralı" />
      </label>
      <p className={s.hint}>{m.segment === "ev" ? "Cevabını ailedeki herkes görür." : `Cevabın yalnızca ${TERMS[m.segment].org} yöneticilerine gider.`} İnternet yoksa bağlantı gelince gönderilir.</p>
    </section>
  );
}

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
  const [rs, setRs] = useState<NabizResponse[]>([]);
  useEffect(() => {
    let off: (() => void) | undefined;
    void import("@/data/nabiz").then(({ watchResponses }) => (off = watchResponses(m.orgId, ev.id, setRs)));
    return () => off?.();
  }, [m.orgId, ev.id]);
  const order: Record<NabizStatus, number> = { mahsur: 0, yardim: 1, guvende: 2 };
  return (
    <section className="panel">
      <h2 className={s.h2}>Ailenin durumu <span className={s.count}>{rs.length}</span></h2>
      {rs.length === 0 ? (
        <p className={s.hint}>Henüz kimse durumunu bildirmedi. Cevaplar geldikçe burada görünür.</p>
      ) : (
        <ul className={n.people}>
          {[...rs].sort((a, b) => order[a.status] - order[b.status]).map((r) => (
            <li key={r.uid}>
              <span className={`chip ${r.status === "guvende" ? "ok" : ""}`}>{r.status === "guvende" ? "İyi" : r.status === "yardim" ? "Yardım lazım" : "Mahsur"}</span>
              <span style={{ display: "flex", flexDirection: "column" }}>
                <b>{r.name}</b>
                <span className={s.hint}>{time(r.at)}{r.note ? ` · “${r.note}”` : ""}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className={s.hint} style={{ marginTop: 10 }}>{TERMS.ev.noCall}</p>
    </section>
  );
}

function Board({ m, ev, sites, say }: { m: Membership; ev: NabizEvent; sites: Site[]; say: (t: string) => void }) {
  const [rs, setRs] = useState<NabizResponse[]>([]);
  const [classes, setClasses] = useState<ClassReport[]>([]);
  const [memberCount, setMemberCount] = useState<number | null>(null);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    const offs: (() => void)[] = [];
    void import("@/data/nabiz").then(({ watchResponses, watchClasses }) => {
      offs.push(watchResponses(m.orgId, ev.id, setRs));
      offs.push(watchClasses(m.orgId, ev.id, setClasses));
    });
    if (allowed(m, "team.manage"))
      void import("@/data/team").then(({ listMembers }) =>
        listMembers(m.orgId).then((x) => setMemberCount(x.filter((y) => y.role !== "guardian").length)).catch(() => undefined),
      );
    return () => offs.forEach((f) => f());
  }, [m.orgId, ev.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const counts = useMemo(() => {
    const c = { guvende: 0, yardim: 0, mahsur: 0 };
    for (const r of rs) c[r.status]++;
    return c;
  }, [rs]);
  const urgent = rs.filter((r) => r.status !== "guvende").sort((a, b) => (a.status === "mahsur" ? -1 : 1) - (b.status === "mahsur" ? -1 : 1));
  const siteName = (id: string) => sites.find((x) => x.id === id)?.name ?? "";
  const waiting = memberCount !== null ? Math.max(0, memberCount - rs.filter((r) => r.role !== "guardian").length) : null;

  async function end() {
    const { endEvent } = await import("@/data/nabiz");
    await endEvent(m.orgId, ev.id);
    if (ev.kind === "tatbikat") {
      // Tatbikat, hazırlık seviyesi şartı olan "Nabız test edildi" kanıtını kampüslere işler.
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
    say("Olay bitirildi");
  }

  return (
    <>
      <section className={n.stats}>
        <div><span className="label">Güvende</span><strong className="m ok">{counts.guvende}</strong></div>
        <div><span className="label">Yardım lazım</span><strong className="m signal">{counts.yardim}</strong></div>
        <div><span className="label">Mahsur</span><strong className="m signal">{counts.mahsur}</strong></div>
        <div><span className="label">Cevap bekleniyor</span><strong className="m">{waiting ?? "—"}</strong></div>
      </section>

      <div className={s.grid2} style={{ alignItems: "start" }}>
        <section className="panel">
          <h2 className={s.h2}>Önce bunlar <span className={s.count}>{urgent.length}</span></h2>
          {urgent.length === 0 ? (
            <p className={s.hint}>Yardım isteyen ya da mahsur kalan yok.</p>
          ) : (
            <ul className={s.list}>
              {urgent.map((r) => (
                <li key={r.uid} className={s.item}>
                  <span className={`${n.pill} ${r.status === "mahsur" ? n.pTrap : n.pHelp}`}>{r.status === "mahsur" ? "Mahsur" : "Yardım"}</span>
                  <span className={s.itemMain}>
                    <b>{r.name}</b>
                    <span>{roleLabel(r.role, m.segment)} · {time(r.at)}{r.siteIds.length ? ` · ${r.siteIds.map(siteName).filter(Boolean).join(", ")}` : ""}</span>
                    {r.note && <span style={{ color: "var(--ink)" }}>“{r.note}”</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <h2 className={s.h2}>{TERMS[m.segment].Group} yoklamaları <span className={s.count}>{classes.length}</span></h2>
          {classes.length === 0 ? (
            <p className={s.hint}>Henüz {TERMS[m.segment].group} yoklaması girilmedi.</p>
          ) : (
            <table>
              <thead><tr><th>{TERMS[m.segment].Group}</th><th>Durum</th><th>{m.segment === "okul" ? "Teslim" : "Buluşma"}</th><th>Saat</th></tr></thead>
              <tbody>
                {[...classes].sort((a, b) => a.className.localeCompare(b.className, "tr")).map((c) => (
                  <tr key={c.id}>
                    <td><b>{c.className}</b><div className={s.hint}>{siteName(c.siteId)}</div></td>
                    <td className={`m ${c.present === c.total ? "ok" : "signal"}`}>{c.present}/{c.total}</td>
                    <td>{c.pickup ?? "—"}</td>
                    <td className="m">{time(c.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>

      <section className="panel">
        <h2 className={s.h2}>Güvende olanlar <span className={s.count}>{counts.guvende}</span></h2>
        <div className={n.safeGrid}>
          {rs.filter((r) => r.status === "guvende").map((r) => (
            <span key={r.uid} className="chip ok">{r.name} · {time(r.at)}</span>
          ))}
          {counts.guvende === 0 && <p className={s.hint}>Henüz kimse “güvendeyim” demedi.</p>}
        </div>
      </section>

      {allowed(m, "nabiz.start") && (
        <section className="panel">
          <h2 className={s.h2}>Olayı bitir</h2>
          <p className={s.hint} style={{ marginBottom: 12 }}>
            {ev.kind === "tatbikat"
              ? `Tatbikat bitince ilgili ${TERMS[m.segment].sites} için “Nabız test edildi” kaydı düşer; bu, Örnek hazırlık seviyesinin şartlarından biridir.`
              : "Herkesin durumu netleşince olayı bitir. Kayıtlar geçmişte kalır."}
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

function StartForm({ m, sites, say }: { m: Membership; sites: Site[]; say: (t: string) => void }) {
  const t = TERMS[m.segment];
  const mySites = sites.filter((x) => m.role === "org_admin" || m.siteIds.includes(x.id));
  const [kind, setKind] = useState<NabizKind>("tatbikat");
  const [title, setTitle] = useState("Deprem tatbikatı");
  const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setTitle((prev) => (kind === "tatbikat" && prev === "Deprem" ? "Deprem tatbikatı" : kind === "gercek" && prev === "Deprem tatbikatı" ? "Deprem" : prev));
  }, [kind]);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 2) return setErr("Olaya kısa bir ad ver.");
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
            <b>Tatbikat</b><span>Deneme. Bitince “Nabız test edildi” kaydı düşer.</span>
          </button>
          <button type="button" role="radio" aria-checked={kind === "gercek"} className={`${kind === "gercek" ? n.kOnReal : ""}`} onClick={() => setKind("gercek")}>
            <b>Gerçek olay</b><span>Deprem, yangın, tahliye. Herkesin ekranı kırmızıya döner.</span>
          </button>
        </div>
        <label className="field"><span>Başlık</span><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} /></label>
        {mySites.length > 1 && (
          <div className="field">
            <span>{t.Sites} {m.role === "org_admin" ? "(seçmezsen tüm kurum)" : ""}</span>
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
        {err && <p className={s.err} role="alert">{err}</p>}
        <div className={s.actions}>
          <button type="submit" className={`btn ${kind === "gercek" ? "btn-signal" : "btn-ink"}`} disabled={busy}>
            {busy ? "Başlatılıyor…" : kind === "gercek" ? "Gerçek olayı bildir" : "Tatbikatı başlat"}
          </button>
        </div>
      </form>
    </section>
  );
}

function History({ m }: { m: Membership }) {
  const [evs, setEvs] = useState<NabizEvent[]>([]);
  useEffect(() => {
    let off: (() => void) | undefined;
    void import("@/data/nabiz").then(({ watchRecent }) => (off = watchRecent(m.orgId, setEvs)));
    return () => off?.();
  }, [m.orgId]);
  const past = evs.filter((e) => !e.active);
  if (past.length === 0) return null;
  return (
    <section className="panel">
      <h2 className={s.h2}><Icon name="clock" size={20} />Geçmiş</h2>
      <ul className={s.list}>
        {past.map((e) => (
          <li key={e.id} className={s.item}>
            <span className={`chip ${e.kind === "gercek" ? "sig" : ""}`}>{e.kind === "gercek" ? "Gerçek" : "Tatbikat"}</span>
            <span className={s.itemMain}><b>{e.title}</b><span>{dateTime(e.startedAt)} – {time(e.endedAt)} · {e.startedByName}</span></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
