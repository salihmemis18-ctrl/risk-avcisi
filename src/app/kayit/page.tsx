"use client";

import { useEffect, useMemo, useState } from "react";
import Shell from "@/components/Shell";
import { allowed } from "@/components/AuthProvider";
import { Redirect } from "@/components/EmptyOrg";
import { getRepo } from "@/data";
import { ACTION_GROUPS, ACTION_LABEL, listAudit, type AuditEntry } from "@/data/audit";
import { roleLabel, TERMS } from "@/core/terms";
import type { Membership } from "@/data/firebase-repo";
import type { Site } from "@/core/types";
import s from "./kayit.module.css";
import { PageHelp } from "@/components/Guide";

export default function KayitPage() {
  return <Shell active="kayit">{(m) => (allowed(m, "org.manage") ? <Kayit m={m} /> : <Redirect to="/panel" />)}</Shell>;
}

const day = (iso: string) => new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "long" });
const time = (iso: string) => new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });

function Kayit({ m }: { m: Membership }) {
  const t = TERMS[m.segment];
  const [list, setList] = useState<AuditEntry[] | null>(null);
  const [sites, setSites] = useState<Site[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [group, setGroup] = useState("tumu");
  const [site, setSite] = useState("tumu");
  const [q, setQ] = useState("");

  useEffect(() => {
    Promise.all([listAudit(m.orgId), getRepo().listSites(m.orgId)])
      .then(([l, ss]) => {
        setList(l);
        setSites(ss);
      })
      .catch((e) => setErr((e as { code?: string }).code === "permission-denied" ? "İşlem kaydını görme yetkin yok." : "İşlem kaydı yüklenemedi."));
  }, [m.orgId]);

  const siteName = useMemo(() => Object.fromEntries(sites.map((x) => [x.id, x.name])), [sites]);

  const shown = useMemo(() => {
    if (!list) return [];
    const g = ACTION_GROUPS.find((x) => x.id === group);
    const needle = q.trim().toLocaleLowerCase("tr");
    return list.filter(
      (e) =>
        (!g || g.actions.includes(e.action)) &&
        (site === "tumu" || e.siteId === site) &&
        (!needle || `${e.name} ${e.text}`.toLocaleLowerCase("tr").includes(needle)),
    );
  }, [list, group, site, q]);

  const byDay = useMemo(() => {
    const out: { day: string; items: AuditEntry[] }[] = [];
    for (const e of shown) {
      const d = day(e.at);
      if (out.at(-1)?.day !== d) out.push({ day: d, items: [] });
      out.at(-1)!.items.push(e);
    }
    return out;
  }, [shown]);

  function exportCsv() {
    const esc = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    const rows = shown.map((e) =>
      [new Date(e.at).toLocaleString("tr-TR"), e.name, roleLabel(e.role, m.segment), ACTION_LABEL[e.action], e.siteId ? siteName[e.siteId] ?? "" : "", e.text].map(esc).join(";"),
    );
    const csv = "﻿" + ["Zaman;Kişi;Rol;İşlem;Yer;Ayrıntı", ...rows].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `islem kaydi ${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className={s.page}>
      <header className={s.head}>
        <div>
          <span className="label">{m.orgName}</span>
          <h1>İşlem kaydı</h1>
          <p className="muted">Kim, neyi, ne zaman yaptı. Kayıtlar değiştirilemez ve silinemez.</p>
        </div>
        <button type="button" className="btn" onClick={exportCsv} disabled={!shown.length}>Excel’e aktar</button>
      </header>
      <PageHelp id="kayit">
              <p>Uygulamada kim, ne zaman, ne yaptı: tarama cevapları, kapatılan işler, onaylar, Nabız olayları. Kayıtlar silinemez ve değiştirilemez; bir denetimde “bunu kim yaptı?” sorusunun cevabı buradadır.</p>
            </PageHelp>

      <div className={s.filters}>
        <div role="tablist" aria-label="İşlem türü" className={s.tabs}>
          {[{ id: "tumu", label: "Tümü" }, ...ACTION_GROUPS].map((g) => (
            <button key={g.id} type="button" role="tab" aria-selected={group === g.id} onClick={() => setGroup(g.id)}>{g.label}</button>
          ))}
        </div>
        <select className="input" value={site} onChange={(e) => setSite(e.target.value)} aria-label={t.Site}>
          <option value="tumu">Bütün {t.sites}</option>
          {sites.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kişi ya da kelime ara" aria-label="Ara" />
      </div>

      {err && <p className="signal">{err}</p>}
      {!err && list === null && <p className="muted">Yükleniyor…</p>}
      {list !== null && shown.length === 0 && (
        <p className={s.empty}>{list.length === 0 ? "Henüz kayıt yok. Taramada, eylemlerde ve ekipte yapılan her işlem burada görünecek." : "Bu süzgece uyan kayıt yok."}</p>
      )}

      {byDay.map((d) => (
        <section key={d.day} className={s.day}>
          <h2>{d.day}</h2>
          <ul>
            {d.items.map((e) => (
              <li key={e.id}>
                <span className={`m ${s.time}`}>{time(e.at)}</span>
                <span className={s.body}>
                  <span className={s.who}><b>{e.name}</b> · {roleLabel(e.role, m.segment)}{e.siteId && siteName[e.siteId] ? ` · ${siteName[e.siteId]}` : ""}</span>
                  <span>{e.text}</span>
                </span>
                <span className={s.tag}>{ACTION_LABEL[e.action]}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {list && list.length >= 300 && <p className="muted" style={{ fontSize: 13 }}>Son 300 kayıt gösteriliyor.</p>}
    </div>
  );
}
