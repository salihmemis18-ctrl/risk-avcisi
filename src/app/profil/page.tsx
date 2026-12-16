"use client";

import { InstallApp } from "@/components/Pwa";
import { TERMS } from "@/core/terms";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { roleLabel } from "@/core/terms";
import type { Membership } from "@/data/firebase-repo";
import Shell, { useToast } from "@/components/Shell";
import Icon, { type IconName } from "@/components/Icon";
import { allowed, useAuth } from "@/components/AuthProvider";
import s from "../app.module.css";

export default function ProfilPage() {
  return <Shell active="profil">{(m) => <Profil m={m} />}</Shell>;
}

function Profil({ m }: { m: Membership }) {
  const { demo, refresh, signOut } = useAuth();
  const router = useRouter();
  const [name, setName] = useState(m.name);
  const [toast, say] = useToast();

  const links: { href: string; icon: IconName; label: string; show: boolean }[] = [
    { href: "/ekip", icon: "team", label: "Ekip ve davetler", show: allowed(m, "team.manage") },
    { href: "/kurum", icon: "building", label: m.segment === "ev" ? "Aile ve ev" : `${TERMS[m.segment].Org} ve ${TERMS[m.segment].sites}`, show: allowed(m, "org.manage") },
    { href: "/ozet", icon: "doc", label: `${TERMS[m.segment].summary} (PDF, Excel)`, show: allowed(m, "report.view") },
    { href: "/rapor", icon: "doc", label: "Rapor", show: allowed(m, "report.view") },
    { href: "/kayit", icon: "clock", label: "İşlem kaydı", show: allowed(m, "org.manage") },
    { href: "/saha", icon: "scan", label: m.segment === "ev" ? "Ev taraması" : "Saha taraması", show: allowed(m, "saha.answer") },
    { href: "/eylemler", icon: "check", label: "Eylemler", show: allowed(m, "finding.view") },
    { href: "/bildir", icon: "alert", label: "Risk bildir", show: allowed(m, "risk.report") },
    { href: "/siper", icon: "layers", label: "SİPER", show: allowed(m, "finding.view") },
    { href: "/rehber", icon: "book", label: "Rehber", show: allowed(m, "panel.view") || allowed(m, "guardian.view") },
    { href: "/nabiz", icon: "pulse", label: "Nabız", show: allowed(m, "nabiz.respond") || allowed(m, "guardian.view") },
    { href: "/gizlilik", icon: "shield", label: "Gizlilik ve KVKK", show: true },
  ];

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (demo || name.trim().length < 2) return;
    const [{ renameSelf }, { firebase }, { updateProfile }] = await Promise.all([
      import("@/data/team"),
      import("@/data/firebase-repo"),
      import("firebase/auth"),
    ]);
    await renameSelf(m.orgId, m.uid, name.trim());
    const u = firebase().auth.currentUser;
    if (u) await updateProfile(u, { displayName: name.trim() });
    await refresh();
    say("Adın güncellendi");
  }

  return (
    <>
      {toast}
      <header className={s.head}>
        <span className="eyebrow">Hesap</span>
        <h1>{m.name}</h1>
        <p>{m.email} · {roleLabel(m.role, m.segment)}{m.owner ? " · kurucu" : ""} · {m.orgName}</p>
      </header>

      <ul className={s.menu}>
        {links.filter((l) => l.show).map((l) => (
          <li key={l.href}>
            <Link href={l.href}><Icon name={l.icon} size={20} />{l.label}<span className={s.chev}><Icon name="arrow" size={18} /></span></Link>
          </li>
        ))}
      </ul>

      <section className="panel">
        <h2 className={s.h2}>Uygulama</h2>
        <InstallApp />
      </section>

      {!demo && (
        <>
          <section className="panel">
            <h2 className={s.h2}>Adın</h2>
            <form className={s.form} onSubmit={saveName}>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} aria-label="Ad soyad" autoComplete="name" />
              <div className={s.actions}><button type="submit" className="btn btn-ink" disabled={name.trim() === m.name || name.trim().length < 2}>Kaydet</button></div>
            </form>
          </section>

          <ul className={s.menu}>
            <li>
              <button type="button" onClick={async () => { await signOut(); router.replace("/giris"); }}>
                <Icon name="logout" size={20} />Çıkış yap
              </button>
            </li>
          </ul>

          <DeleteAccount m={m} />
        </>
      )}
    </>
  );
}

function DeleteAccount({ m }: { m: Membership }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [needPass, setNeedPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const word = "SİL";

  async function run() {
    setErr(null);
    setBusy(true);
    try {
      const [{ firebase, deleteOrgCompletely }, { leaveOrg }, auth] = await Promise.all([
        import("@/data/firebase-repo"),
        import("@/data/team"),
        import("firebase/auth"),
      ]);
      const u = firebase().auth.currentUser;
      if (!u) throw new Error("Oturum bulunamadı.");
      if (needPass) {
        await auth.reauthenticateWithCredential(u, auth.EmailAuthProvider.credential(u.email ?? "", password));
      } else {
        // Silme işlemi yakın zamanda giriş ister; önce kimliği doğrula, sonra veriyi sil.
        const last = Number(new Date(u.metadata.lastSignInTime ?? 0));
        if (Date.now() - last > 5 * 60_000) {
          setNeedPass(true);
          setBusy(false);
          return;
        }
      }
      if (m.owner) await deleteOrgCompletely(m.orgId);
      else await leaveOrg(m.orgId, m.uid);
      await auth.deleteUser(u);
      router.replace("/");
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === "auth/requires-recent-login") setNeedPass(true);
      else if (code === "auth/invalid-credential" || code === "auth/wrong-password") setErr("Şifre hatalı.");
      else setErr("Hesap silinemedi. Tekrar dene.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`panel ${s.danger}`}>
      <h2 className={s.h2}><Icon name="trash" size={20} />Hesabı sil</h2>
      <p className={s.hint} style={{ marginBottom: 14 }}>
        {m.owner
          ? "Kurucu olduğun için hesabınla birlikte kurumun ve tüm verisi (kampüsler, lokasyonlar, taramalar, bulgular, Nabız kayıtları, ekip üyelikleri) kalıcı olarak silinir. Bu geri alınamaz."
          : "Hesabın ve bu kurumdaki üyeliğin kalıcı olarak silinir. Kurumun verisi kurumda kalır. Bu geri alınamaz."}
      </p>
      {!open ? (
        <button type="button" className="btn btn-danger" onClick={() => setOpen(true)}>Hesabımı silmek istiyorum</button>
      ) : (
        <div className={s.form}>
          <label className="field">
            <span>Onaylamak için <b>{word}</b> yaz</span>
            <input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </label>
          {needPass && (
            <label className="field">
              <span>Güvenlik için şifreni gir</span>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </label>
          )}
          {err && <p className={s.err} role="alert">{err}</p>}
          <div className={s.actions}>
            <button type="button" className="btn btn-danger" disabled={busy || typed.trim().toLocaleUpperCase("tr") !== word || (needPass && !password)} onClick={run}>
              {busy ? "Siliniyor…" : "Kalıcı olarak sil"}
            </button>
            <button type="button" className="btn" onClick={() => { setOpen(false); setTyped(""); setPassword(""); setNeedPass(false); }}>Vazgeç</button>
          </div>
        </div>
      )}
    </section>
  );
}
