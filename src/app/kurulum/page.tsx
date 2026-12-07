"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { SegmentId } from "@/core/types";
import { createOrg, firebase, seedSampleSchool } from "@/data/firebase-repo";
import { useAuth } from "@/components/AuthProvider";
import styles from "../auth.module.css";

const SEGMENTS: { id: SegmentId; label: string }[] = [
  { id: "okul", label: "Okul / kolej" },
  { id: "kurum", label: "Kurum / holding" },
  { id: "kobi", label: "KOBİ / işletme" },
  { id: "ev", label: "Ev / aile" },
];
const FIRST_SITE: Record<SegmentId, string> = {
  okul: "Ör. Kadıköy kampüsü",
  kurum: "Ör. Genel merkez",
  kobi: "Ör. Merkez şube",
  ev: "Ör. Evimiz",
};
const SITE_LABEL: Record<SegmentId, string> = { okul: "İlk kampüs", kurum: "İlk lokasyon", kobi: "İlk şube", ev: "Evin adı" };

export default function KurulumPage() {
  const { status, uid, email, refresh, signOut } = useAuth();
  const router = useRouter();
  const [orgName, setOrgName] = useState("");
  const [segment, setSegment] = useState<SegmentId>("okul");
  const [site, setSite] = useState("");
  const [sample, setSample] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (status === "signedOut" || status === "error") router.replace("/giris");
    if (status === "ready") router.replace("/panel");
  }, [status, router]);

  if (status !== "noOrg" || !uid) return <main className={styles.screen}><p className="muted">Yükleniyor…</p></main>;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      if (orgName.trim().length < 2) throw new Error(segment === "ev" ? "Ailenize bir ad verin (ör. Yılmaz ailesi)." : "Kurum adını yaz.");
      if (!sample && site.trim().length < 2) throw new Error("İlk kampüsün ya da şubenin adını yaz.");
      setBusy("Kurum oluşturuluyor…");
      const name = firebase().auth.currentUser?.displayName || email || "Kurucu";
      const orgId = await createOrg({
        uid: uid!,
        email: email ?? "",
        name,
        orgName: orgName.trim(),
        segment: sample ? "okul" : segment,
        firstSite: sample ? undefined : site.trim(),
      });
      if (sample) {
        setBusy("Örnek veriler yükleniyor…");
        await seedSampleSchool(orgId, uid!);
      }
      await refresh();
    } catch (x) {
      const code = (x as { code?: string }).code;
      setErr(
        code === "permission-denied"
          ? "Firebase izin vermedi. Güvenlik kuralları henüz yüklenmemiş olabilir."
          : x instanceof Error ? x.message : "Kurulum tamamlanamadı.",
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className={styles.screen}>
      <span className="wordmark" style={{ fontSize: 26 }}>risk avcısı<span>.</span></span>
      <h1>Kurumunu kur</h1>
      <p className="muted" style={{ margin: 0 }}>
        Kurumu kuran kişi yönetici olur; diğerlerini sonra e-postayla davet edersin. Bir kuruma davet edildiysen buradan
        kurum açma: davet eden kişiden, davetin senin e-postana gönderildiğini teyit et ve yeniden giriş yap.
      </p>
      <form onSubmit={submit} className={styles.form}>
        <label>
          <span className="label">{segment === "ev" && !sample ? "Aile adı" : "Kurum adı"}</span>
          <input value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder={segment === "ev" && !sample ? "Ör. Yılmaz ailesi" : "Ör. Deniz Koleji"} required />
        </label>
        <label>
          <span className="label">Kurum türü</span>
          <select value={sample ? "okul" : segment} disabled={sample} onChange={(e) => setSegment(e.target.value as SegmentId)}>
            {SEGMENTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        {!sample && (
          <label>
            <span className="label">{SITE_LABEL[segment]}</span>
            <input value={site} onChange={(e) => setSite(e.target.value)} placeholder={FIRST_SITE[segment]} />
          </label>
        )}
        <label className={styles.check}>
          <input type="checkbox" checked={sample} onChange={(e) => setSample(e.target.checked)} />
          <span>
            Örnek verilerle doldur
            <span className={styles.hint}><br />Üç kampüslü örnek bir okul yüklenir. Göstermek ve denemek için.</span>
          </span>
        </label>
        {err && <p className="signal" role="alert">{err}</p>}
        <button type="submit" className="btn btn-signal" disabled={!!busy}>{busy ?? "Kurumu oluştur"}</button>
      </form>
      <div className={styles.links}>
        <span className="muted">{email}</span>
        <button type="button" onClick={() => void signOut()}>Çıkış yap</button>
      </div>
      <DeleteBareAccount />
    </main>
  );
}

/** Kurumu olmayan kullanıcı da hesabını silebilmeli (mağaza şartı). */
function DeleteBareAccount() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!open)
    return (
      <div className={styles.links}>
        <button type="button" onClick={() => setOpen(true)}>Hesabımı sil</button>
      </div>
    );
  return (
    <form
      className={styles.form}
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr(null);
        try {
          const auth = await import("firebase/auth");
          const u = firebase().auth.currentUser;
          if (!u) return;
          await auth.reauthenticateWithCredential(u, auth.EmailAuthProvider.credential(u.email ?? "", password));
          await auth.deleteUser(u);
          window.location.href = "/";
        } catch (x) {
          const code = (x as { code?: string }).code;
          setErr(code === "auth/invalid-credential" || code === "auth/wrong-password" ? "Şifre hatalı." : "Hesap silinemedi.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <p>Hesabın kalıcı olarak silinir. Onaylamak için şifreni gir.</p>
      <label>
        <span className="label">Şifre</span>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
      </label>
      {err && <p className="signal" role="alert">{err}</p>}
      <button type="submit" className="btn btn-danger" disabled={busy || !password}>{busy ? "Siliniyor…" : "Hesabımı kalıcı olarak sil"}</button>
      <button type="button" className="btn" onClick={() => setOpen(false)}>Vazgeç</button>
    </form>
  );
}
