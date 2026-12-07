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
];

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
      if (orgName.trim().length < 2) throw new Error("Kurum adını yaz.");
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
      <p className="muted" style={{ margin: 0 }}>Kurumu kuran kişi kurum yöneticisi olur. Diğer kullanıcıları sonra davet edersin.</p>
      <form onSubmit={submit} className={styles.form}>
        <label>
          <span className="label">Kurum adı</span>
          <input value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="Ör. Deniz Koleji" required />
        </label>
        <label>
          <span className="label">Kurum türü</span>
          <select value={sample ? "okul" : segment} disabled={sample} onChange={(e) => setSegment(e.target.value as SegmentId)}>
            {SEGMENTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        {!sample && (
          <label>
            <span className="label">İlk kampüs / şube</span>
            <input value={site} onChange={(e) => setSite(e.target.value)} placeholder="Ör. Kadıköy kampüsü" />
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
        <button type="submit" className="btn btn-ink" disabled={!!busy}>{busy ?? "Kurumu oluştur"}</button>
      </form>
      <div className={styles.links}>
        <span className="muted">{email}</span>
        <button type="button" onClick={() => void signOut()}>Çıkış yap</button>
      </div>
    </main>
  );
}
