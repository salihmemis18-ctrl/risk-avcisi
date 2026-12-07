"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { SegmentId } from "@/core/types";
import { createOrg, firebase, seedSample } from "@/data/firebase-repo";
import { TERMS } from "@/core/terms";
import { useAuth } from "@/components/AuthProvider";
import styles from "../auth.module.css";

const SEGMENTS: { id: SegmentId; label: string; d: string }[] = [
  { id: "okul", label: "Okul / kolej", d: "Kampüsler, sınıflar, öğretmen ve veli ekranları" },
  { id: "kurum", label: "Şirket / holding", d: "Lokasyonlar (merkez, fabrika, depo), birimler, çalışanlar" },
  { id: "kobi", label: "KOBİ / işletme", d: "Şubeler, ekipler, çalışanlar; sade kontrol listesi" },
  { id: "ev", label: "Ev / aile", d: "Evin hazırlığı ve deprem anında aileye “iyiyim” bildirimi" },
];
const ORG_PLACEHOLDER: Record<SegmentId, string> = { okul: "Ör. Deniz Koleji", kurum: "Ör. Deniz Holding A.Ş.", kobi: "Ör. Deniz Lokantası", ev: "Ör. Yılmaz ailesi" };
const ORG_LABEL: Record<SegmentId, string> = { okul: "Okulun adı", kurum: "Şirketin adı", kobi: "İşletmenin adı", ev: "Aile adı" };
const SAMPLE_DESC: Record<SegmentId, string> = {
  okul: "Üç kampüslü örnek bir okul yüklenir.",
  kurum: "Genel merkez, fabrika ve depo ile örnek bir holding yüklenir.",
  kobi: "İki şubeli örnek bir lokanta yüklenir.",
  ev: "Örnek bir ev ve hazırlık durumu yüklenir.",
};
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
      if (!sample && site.trim().length < 2) throw new Error(`İlk ${TERMS[segment].site} adını yaz.`);
      setBusy("Kuruluyor…");
      const name = firebase().auth.currentUser?.displayName || email || "Kurucu";
      const orgId = await createOrg({
        uid: uid!,
        email: email ?? "",
        name,
        orgName: orgName.trim(),
        segment,
        firstSite: sample ? undefined : site.trim(),
      });
      if (sample) {
        setBusy("Örnek veriler yükleniyor…");
        await seedSample(orgId, uid!, segment);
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
      <h1>Hesabını kur</h1>
      <p className="muted" style={{ margin: 0 }}>
        Kurumu kuran kişi yönetici olur; diğerlerini sonra e-postayla davet edersin. Bir kuruma davet edildiysen buradan
        kurum açma: davet eden kişiden, davetin senin e-postana gönderildiğini teyit et ve yeniden giriş yap.
      </p>
      <form onSubmit={submit} className={styles.form}>
        <fieldset className={styles.segments}>
          <legend className="label">Ne için kullanacaksın?</legend>
          {SEGMENTS.map((x) => (
            <label key={x.id} className={styles.segment}>
              <input type="radio" name="segment" value={x.id} checked={segment === x.id} onChange={() => setSegment(x.id)} />
              <span><b>{x.label}</b><span>{x.d}</span></span>
            </label>
          ))}
        </fieldset>
        <label>
          <span className="label">{ORG_LABEL[segment]}</span>
          <input value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder={ORG_PLACEHOLDER[segment]} required />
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
            <span className={styles.hint}><br />{SAMPLE_DESC[segment]} Göstermek ve denemek için.</span>
          </span>
        </label>
        {err && <p className="signal" role="alert">{err}</p>}
        <button type="submit" className="btn btn-signal" disabled={!!busy}>{busy ?? (segment === "ev" ? "Aileyi oluştur" : "Oluştur")}</button>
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
