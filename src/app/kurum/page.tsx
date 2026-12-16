"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { TERMS } from "@/core/terms";
import type { Site } from "@/core/types";
import { getRepo } from "@/data";
import type { Membership } from "@/data/firebase-repo";
import Shell, { useToast } from "@/components/Shell";
import Icon from "@/components/Icon";
import { allowed, useAuth } from "@/components/AuthProvider";
import { Redirect } from "@/components/EmptyOrg";
import { useSelectedSite } from "@/components/session";
import HazardCard from "@/components/HazardCard";
import s from "../app.module.css";

const SEGMENT_LABEL = { okul: "Okul / kolej", kurum: "Şirket / holding", kobi: "KOBİ / işletme", ev: "Ev / aile" } as const;

export default function KurumPage() {
  const { demo } = useAuth();
  return (
    <Shell active="kurum">
      {(m) => (!allowed(m, "org.manage") ? <Redirect to="/profil" /> : demo ? <div className={s.empty}><b>{m.segment === "ev" ? "Aile ayarları" : `${TERMS[m.segment].Org} ayarları`} canlı sürümde</b>Demo modunda değiştirilemez.{m.segment !== "ev" && <> QR afişini ve afişten açılan bildirim sayfasını yine de deneyebilirsiniz.<div style={{ marginTop: 14 }}><Link href="/afis" className="btn btn-ink">QR afişini dene</Link></div></>}</div> : <Kurum m={m} />)}
    </Shell>
  );
}

function Kurum({ m }: { m: Membership }) {
  const { refresh } = useAuth();
  const t = TERMS[m.segment];
  const [sites, setSites] = useState<Site[] | null>(null);
  const [orgName, setOrgName] = useState(m.orgName);
  const [newSite, setNewSite] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [, setSelected] = useSelectedSite();
  const [toast, say] = useToast();

  const load = useCallback(async () => {
    setSites(await getRepo().listSites(m.orgId));
  }, [m.orgId]);
  useEffect(() => {
    void load();
  }, [load]);

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (orgName.trim().length < 2) return setErr("Kurum adı en az 2 harf olmalı.");
    setErr(null);
    const team = await import("@/data/team");
    await team.renameOrg(m.orgId, orgName.trim());
    await refresh();
    say("Kurum adı güncellendi");
  }

  async function addSite(e: React.FormEvent) {
    e.preventDefault();
    if (newSite.trim().length < 2) return setErr(`${t.Site} adını yaz.`);
    setErr(null);
    setBusy(true);
    try {
      const { addSite } = await import("@/data/firebase-repo");
      await addSite(m.orgId, newSite.trim(), m.segment, m.uid);
      setNewSite("");
      say(`${t.Site} eklendi, boş saha taraması açıldı`);
      await load();
    } catch {
      setErr(`${t.Site} eklenemedi.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {toast}
      <header className={s.head}>
        <span className="eyebrow">Kurum</span>
        <h1>{m.orgName}</h1>
        <p>{SEGMENT_LABEL[m.segment]} · {sites?.length ?? "…"} {t.site}</p>
      </header>

      <div className={s.grid2} style={{ alignItems: "start" }}>
        <section className="panel">
          <h2 className={s.h2}>Kurum adı</h2>
          <form className={s.form} onSubmit={saveName}>
            <input className="input" value={orgName} onChange={(e) => setOrgName(e.target.value)} aria-label="Kurum adı" />
            <div className={s.actions}><button type="submit" className="btn btn-ink" disabled={orgName.trim() === m.orgName}>Kaydet</button></div>
          </form>
        </section>

        <section className="panel">
          <h2 className={s.h2}>Yeni {t.site}</h2>
          <form className={s.form} onSubmit={addSite}>
            <input className="input" value={newSite} onChange={(e) => setNewSite(e.target.value)} placeholder={m.segment === "ev" ? "Ör. Evimiz" : `Ör. Kadıköy ${t.site}`} aria-label={`${t.Site} adı`} />
            <div className={s.actions}><button type="submit" className="btn btn-signal" disabled={busy}><Icon name="plus" size={18} />{busy ? "Ekleniyor…" : `${t.Site} ekle`}</button></div>
          </form>
        </section>
      </div>
      {err && <p className={s.err} role="alert">{err}</p>}

      <section className="panel">
        <h2 className={s.h2}>{t.Sites} <span className={s.count}>{sites?.length ?? ""}</span></h2>
        {!sites ? (
          <p className={s.hint}>Yükleniyor…</p>
        ) : sites.length === 0 ? (
          <div className={s.empty}><b>Henüz {t.site} yok</b>Yukarıdan ilkini ekle.</div>
        ) : (
          <ul className={s.list}>
            {sites.map((x) => (
              <SiteRow key={x.id} x={x} orgId={m.orgId} onSaved={async () => { say("Kaydedildi"); await load(); }} onOpen={() => setSelected(x.id)} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function SiteRow({ x, orgId, onSaved, onOpen }: { x: Site; orgId: string; onSaved: () => Promise<void>; onOpen: () => void }) {
  const [edit, setEdit] = useState(false);
  const [hz, setHz] = useState(false);
  const [name, setName] = useState(x.name);
  return (
    <li className={s.item} style={{ flexWrap: "wrap" }}>
      <span className={s.avatar}><Icon name="building" size={18} /></span>
      {edit ? (
        <form
          className={s.itemMain}
          style={{ flexDirection: "row", gap: 8 }}
          onSubmit={async (e) => {
            e.preventDefault();
            if (name.trim().length < 2) return;
            const team = await import("@/data/team");
            await team.renameSite(orgId, x.id, name.trim());
            setEdit(false);
            await onSaved();
          }}
        >
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus aria-label="Yeni ad" />
          <button type="submit" className="btn btn-ink btn-sm">Kaydet</button>
        </form>
      ) : (
        <span className={s.itemMain}><b>{x.name}</b>{(x.district || x.province) && <span>{[x.district, x.province].filter(Boolean).join(", ")}</span>}</span>
      )}
      <span className={s.itemSide}>
        <button type="button" className="btn btn-sm" onClick={() => setHz(!hz)}>{hz ? "Tehlikeyi gizle" : "Konum tehlikesi"}</button>
        <button type="button" className="btn btn-sm" onClick={() => setEdit(!edit)}>{edit ? "Vazgeç" : "Adını değiştir"}</button>
        <Link href={`/afis?yer=${x.id}`} className="btn btn-sm">QR afişi</Link>
        <Link href="/panel" className="btn btn-sm" onClick={onOpen}>Panelde aç</Link>
      </span>
      {hz && (
        <div style={{ width: "100%", paddingTop: 12 }}>
          <HazardCard site={x} orgId={orgId} canEdit onSaved={onSaved} />
        </div>
      )}
    </li>
  );
}
