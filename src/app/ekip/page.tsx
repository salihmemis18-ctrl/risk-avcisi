"use client";

import { useCallback, useEffect, useState } from "react";
import { invitableRoles, roleLabel, TERMS, usesGroups } from "@/core/terms";
import type { Role, SegmentId, Site } from "@/core/types";
import { getRepo } from "@/data";
import type { Membership } from "@/data/firebase-repo";
import Shell, { useToast } from "@/components/Shell";
import Icon from "@/components/Icon";
import { allowed, useAuth } from "@/components/AuthProvider";
import { Redirect } from "@/components/EmptyOrg";
import s from "../app.module.css";
import { PageHelp } from "@/components/Guide";

type Member = import("@/data/team").Member;
type Invite = import("@/data/team").Invite;

const needsSites = (r: Role) => r !== "org_admin";
/** Yoklama birimi (okulda sınıf, şirkette birim): öğretmen/çalışan ve veli/yakın için. Evde yok. */
const needsClasses = (r: Role, seg: SegmentId) => usesGroups(seg) && (r === "staff" || r === "guardian");
/** Okulda sınıf zorunlu; şirkette çalışan için isteğe bağlı, yakın için zorunlu. */
const classesRequired = (r: Role, seg: SegmentId) => needsClasses(r, seg) && (seg === "okul" || r === "guardian");
const parseClasses = (t: string, seg: SegmentId = "okul") =>
  t.split(/[,;\n]/).map((x) => (seg === "okul" ? x.trim().toLocaleUpperCase("tr") : x.trim())).filter(Boolean).slice(0, 20);
const classLabel = (r: Role, seg: SegmentId) =>
  seg === "okul" ? (r === "guardian" ? "Çocuğun sınıfı" : "Sınıfları") : r === "guardian" ? `Yakınının çalıştığı ${TERMS[seg].group}` : `${TERMS[seg].Group} (isteğe bağlı)`;

export default function EkipPage() {
  const { demo } = useAuth();
  return (
    <Shell active="ekip">
      {(m) =>
        !allowed(m, "team.manage") ? (
          <Redirect to="/profil" />
        ) : demo ? (
          <div className={s.empty}><b>{m.segment === "ev" ? "Aile üyelerini davet etmek" : "Ekip yönetimi"} canlı sürümde</b>Demo modunda davet gönderilemez.</div>
        ) : (
          <Ekip m={m} />
        )
      }
    </Shell>
  );
}

function Ekip({ m }: { m: Membership }) {
  const t = TERMS[m.segment];
  const [members, setMembers] = useState<Member[] | null>(null);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [toast, say] = useToast();

  const load = useCallback(async () => {
    try {
      const team = await import("@/data/team");
      const [mm, ii, ss] = await Promise.all([team.listMembers(m.orgId), team.listInvites(m.orgId), getRepo().listSites(m.orgId)]);
      setMembers(mm);
      setInvites(ii);
      setSites(ss);
    } catch (e) {
      setErr((e as { code?: string }).code === "permission-denied" ? "Bu sayfayı görme yetkin yok." : "Ekip yüklenemedi.");
    }
  }, [m.orgId]);

  useEffect(() => {
    void load();
  }, [load]);

  const siteName = (id: string) => sites.find((x) => x.id === id)?.name ?? "—";

  return (
    <>
      {toast}
      <header className={s.head}>
        <span className="eyebrow">{TERMS[m.segment].Team}</span>
        <h1>Kim ne görecek, sen belirle.</h1>
        <p>Kişiyi e-postasıyla davet et; o e-postayla hesap açıp doğruladığında kendiliğinden ekibe katılır.</p>
      </header>
      <PageHelp id="ekip">
              <p>Uygulamayı kullanacak kişileri buradan davet edin ve her birine rol verin:</p>
              {m.segment === "ev" ? (
                <ul>
                  <li><b>Aile üyesi:</b> evdeki işleri görür, risk bildirir, olay anında “iyiyim” der ve ailenin durumunu görür.</li>
                  <li><b>Yakın:</b> başka şehirdeki akraba; yalnızca olay anında ailenin durumunu görür, kendisi de bildirebilir.</li>
                </ul>
              ) : (
                <ul>
                  <li><b>{roleLabel("org_admin", m.segment)}:</b> her şeyi görür, iş atar, onaylar.</li>
                  <li><b>{roleLabel("site_admin", m.segment)}:</b> kendi {TERMS[m.segment].site} işlerini yürütür, Nabız'ı başlatır.</li>
                  <li><b>{roleLabel("assessor", m.segment)}:</b> saha taramasını yapar.</li>
                  <li><b>{roleLabel("staff", m.segment)}:</b> kendisine atanan işleri görür, risk bildirir, Nabız'da durumunu söyler.</li>
                  <li><b>{roleLabel("guardian", m.segment)}:</b> yalnızca olay anında yakınının durumunu görür.</li>
                </ul>
              )}
              <p>Emin değilseniz herkesi en sınırlı rolle ({roleLabel("staff", m.segment).toLocaleLowerCase("tr")}) ekleyin; rolü sonra değiştirebilirsiniz.</p>
            </PageHelp>

      {err && <p className={s.err}>{err}</p>}

      <div className={s.grid2} style={{ alignItems: "start" }}>
        <section className="panel">
          <h2 className={s.h2}>Davet et</h2>
          <InviteForm m={m} sites={sites} onDone={async (email) => { say(`${email} davet edildi`); await load(); }} />
        </section>

        <section className="panel">
          <h2 className={s.h2}>Bekleyen davetler <span className={s.count}>{invites.length}</span></h2>
          {invites.length === 0 ? (
            <p className={s.hint}>Bekleyen davet yok.</p>
          ) : (
            <ul className={s.list}>
              {invites.map((i) => (
                <li key={i.email} className={s.item}>
                  <span className={s.avatar}><Icon name="mail" size={18} /></span>
                  <span className={s.itemMain}>
                    <b>{i.email}</b>
                    <span>{roleLabel(i.role, m.segment)}{i.siteIds.length ? ` · ${i.siteIds.map(siteName).join(", ")}` : ""}{i.classes.length ? ` · ${i.classes.join(", ")}` : ""}</span>
                  </span>
                  <span className={s.itemSide}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={async () => {
                        const team = await import("@/data/team");
                        await team.cancelInvite(i.email);
                        say("Davet iptal edildi");
                        await load();
                      }}
                    >
                      İptal et
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className={s.hint} style={{ marginTop: 14 }}>
            Davetliye bu adresi gönder: <span className="m">{typeof window !== "undefined" ? `${location.origin}/giris` : "/giris"}</span>
          </p>
        </section>
      </div>

      <section className="panel">
        <h2 className={s.h2}>Ekip <span className={s.count}>{members?.length ?? "…"}</span></h2>
        {!members ? (
          <p className={s.hint}>Yükleniyor…</p>
        ) : (
          <ul className={s.list}>
            {members.map((x) => (
              <MemberRow key={x.uid} x={x} m={m} sites={sites} siteName={siteName} onChange={load} say={say} siteWord={t.sites} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function InviteForm({ m, sites, onDone }: { m: Membership; sites: Site[]; onDone: (email: string) => Promise<void> }) {
  const t = TERMS[m.segment];
  const roles = invitableRoles(m.segment);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>(roles.includes("staff") ? "staff" : roles[0]);
  const [siteIds, setSiteIds] = useState<string[]>([]);
  const [classes, setClasses] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (sites.length === 1) setSiteIds([sites[0].id]);
  }, [sites]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (needsSites(role) && siteIds.length === 0) return setErr(`En az bir ${t.site} seç.`);
    if (classesRequired(role, m.segment) && parseClasses(classes, m.segment).length === 0)
      return setErr(m.segment === "okul" ? (role === "guardian" ? "Çocuğun sınıfını yaz (ör. 3-B)." : "Öğretmenin sınıflarını yaz (ör. 3-B, 4-A).") : `Yakınının çalıştığı ${t.group} adını yaz (ör. ${t.groupExample.split(",")[0]}).`);
    setBusy(true);
    try {
      const team = await import("@/data/team");
      if (email.trim().toLowerCase() === m.email.toLowerCase()) throw new Error("Kendini davet edemezsin.");
      await team.createInvite({
        email,
        orgId: m.orgId,
        orgName: m.orgName,
        role,
        siteIds: needsSites(role) ? siteIds : [],
        classes: needsClasses(role, m.segment) ? parseClasses(classes, m.segment) : [],
        invitedBy: m.uid,
        invitedByName: m.name,
      });
      const shown = email.trim();
      setEmail("");
      setClasses("");
      await onDone(shown);
    } catch (x) {
      setErr((x as { code?: string }).code === "permission-denied" ? "Davet oluşturulamadı: yetki yok." : x instanceof Error ? x.message : "Davet oluşturulamadı.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={s.form} onSubmit={submit}>
      <label className="field">
        <span>E-posta</span>
        <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.emailHint} required autoComplete="off" />
      </label>
      <label className="field">
        <span>Rol</span>
        <select className="input" value={role} onChange={(e) => setRole(e.target.value as Role)}>
          {roles.map((r) => <option key={r} value={r}>{roleLabel(r, m.segment)}</option>)}
        </select>
      </label>
      {needsSites(role) && (
        <div className="field">
          <span>{t.Sites}</span>
          {sites.length === 0 ? (
            <p className={s.hint}>Önce Kurum sayfasından {t.site} ekle.</p>
          ) : (
            <div className={s.checks}>
              {sites.map((x) => (
                <label key={x.id}>
                  <input
                    type="checkbox"
                    checked={siteIds.includes(x.id)}
                    onChange={(e) => setSiteIds(e.target.checked ? [...siteIds, x.id] : siteIds.filter((i) => i !== x.id))}
                  />
                  {x.name}
                </label>
              ))}
            </div>
          )}
        </div>
      )}
      {needsClasses(role, m.segment) && (
        <label className="field">
          <span>{classLabel(role, m.segment)}</span>
          <input className="input" value={classes} onChange={(e) => setClasses(e.target.value)} placeholder={role === "guardian" ? t.groupExample.split(",")[0] : t.groupExample} />
        </label>
      )}
      {err && <p className={s.err} role="alert">{err}</p>}
      <button type="submit" className="btn btn-signal" disabled={busy}>{busy ? "Gönderiliyor…" : "Davet et"}</button>
    </form>
  );
}

function MemberRow({
  x, m, sites, siteName, onChange, say, siteWord,
}: {
  x: Member; m: Membership; sites: Site[]; siteName: (id: string) => string; onChange: () => Promise<void>; say: (t: string) => void; siteWord: string;
}) {
  const [edit, setEdit] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [role, setRole] = useState<Role>(x.role);
  const [siteIds, setSiteIds] = useState<string[]>(x.siteIds);
  const [classes, setClasses] = useState(x.classes.join(", "));
  const [err, setErr] = useState<string | null>(null);
  const self = x.uid === m.uid;
  const roles = invitableRoles(m.segment);

  async function save() {
    setErr(null);
    try {
      const team = await import("@/data/team");
      await team.updateMember(m.orgId, x.uid, {
        role,
        siteIds: needsSites(role) ? siteIds : [],
        classes: needsClasses(role, m.segment) ? parseClasses(classes, m.segment) : [],
      });
      setEdit(false);
      say("Kaydedildi");
      await onChange();
    } catch {
      setErr("Kaydedilemedi.");
    }
  }

  async function remove() {
    try {
      const team = await import("@/data/team");
      await team.removeMember(m.orgId, x.uid);
      say(`${x.name} ekipten çıkarıldı`);
      await onChange();
    } catch {
      setErr("Çıkarılamadı.");
    }
  }

  return (
    <li className={s.item} style={{ flexWrap: "wrap" }}>
      <span className={s.avatar}>{(x.name || "?").slice(0, 1).toLocaleUpperCase("tr")}</span>
      <span className={s.itemMain}>
        <b>{x.name}{self ? " (sen)" : ""}</b>
        <span>
          {x.email} · {roleLabel(x.role, m.segment)}
          {x.siteIds.length ? ` · ${x.siteIds.map(siteName).join(", ")}` : x.role === "org_admin" ? ` · tüm ${siteWord}` : ""}
          {x.classes.length ? ` · ${x.classes.join(", ")}` : ""}
        </span>
      </span>
      {!self && (
        <span className={s.itemSide}>
          <button type="button" className="btn btn-sm" onClick={() => setEdit(!edit)}>{edit ? "Vazgeç" : "Düzenle"}</button>
          {confirm ? (
            <>
              <button type="button" className="btn btn-sm btn-danger" onClick={remove}>Evet, çıkar</button>
              <button type="button" className="btn btn-sm" onClick={() => setConfirm(false)}>Hayır</button>
            </>
          ) : (
            <button type="button" className="btn btn-sm btn-danger" onClick={() => setConfirm(true)} aria-label={`${x.name} kişisini ekipten çıkar`}>
              <Icon name="trash" size={16} />
            </button>
          )}
        </span>
      )}
      {edit && (
        <div className={s.form} style={{ width: "100%", padding: "14px 0 0 52px" }}>
          <label className="field">
            <span>Rol</span>
            <select className="input" value={role} onChange={(e) => setRole(e.target.value as Role)}>
              {roles.map((r) => <option key={r} value={r}>{roleLabel(r, m.segment)}</option>)}
            </select>
          </label>
          {needsSites(role) && (
            <div className={s.checks}>
              {sites.map((st) => (
                <label key={st.id}>
                  <input type="checkbox" checked={siteIds.includes(st.id)} onChange={(e) => setSiteIds(e.target.checked ? [...siteIds, st.id] : siteIds.filter((i) => i !== st.id))} />
                  {st.name}
                </label>
              ))}
            </div>
          )}
          {needsClasses(role, m.segment) && (
            <label className="field">
              <span>{TERMS[m.segment].groups.charAt(0).toLocaleUpperCase("tr") + TERMS[m.segment].groups.slice(1)}</span>
              <input className="input" value={classes} onChange={(e) => setClasses(e.target.value)} placeholder={TERMS[m.segment].groupExample} />
            </label>
          )}
          {err && <p className={s.err}>{err}</p>}
          <div className={s.actions}><button type="button" className="btn btn-ink btn-sm" onClick={save}>Kaydet</button></div>
        </div>
      )}
    </li>
  );
}
