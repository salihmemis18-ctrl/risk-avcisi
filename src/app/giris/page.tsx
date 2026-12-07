"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { firebase } from "@/data/firebase-repo";
import { useAuth } from "@/components/AuthProvider";
import styles from "../auth.module.css";

const ERR: Record<string, string> = {
  "auth/invalid-credential": "E-posta ya da şifre hatalı.",
  "auth/invalid-email": "E-posta adresi geçersiz.",
  "auth/user-not-found": "Bu e-postayla kayıtlı kullanıcı yok.",
  "auth/wrong-password": "Şifre hatalı.",
  "auth/email-already-in-use": "Bu e-postayla zaten hesap var. Giriş yapmayı dene.",
  "auth/weak-password": "Şifre en az 6 karakter olmalı.",
  "auth/too-many-requests": "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.",
  "auth/network-request-failed": "İnternet bağlantısı yok.",
  "auth/operation-not-allowed": "E-posta ile giriş Firebase'de henüz açılmamış.",
};

function message(e: unknown) {
  const code = (e as { code?: string })?.code ?? "";
  return ERR[code] ?? "Bir sorun oldu. Tekrar dene.";
}

export default function GirisPage() {
  const { status, demo, error, refresh, signOut, invite, email: myEmail } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<"giris" | "kayit">("giris");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status === "ready") router.replace("/panel");
    if (status === "noOrg") router.replace("/kurulum");
  }, [status, router]);

  if (demo)
    return (
      <main className={styles.screen}>
        <p>Demo modundasın; giriş gerekmiyor.</p>
        <Link href="/panel">Panele git →</Link>
      </main>
    );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setInfo(null);
    try {
      const { auth } = firebase();
      if (mode === "kayit") {
        if (name.trim().length < 2) throw { code: "x", msg: "Adını yaz." };
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: name.trim() });
        // Davetle gelen kişi ekibe katılmak için e-postasını doğrulamalı.
        await sendEmailVerification(cred.user).catch(() => undefined);
        await refresh();
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (x) {
      setErr((x as { msg?: string }).msg ?? message(x));
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    setErr(null);
    if (!email.trim()) return setErr("Önce e-posta adresini yaz.");
    try {
      await sendPasswordResetEmail(firebase().auth, email.trim());
      setInfo("Şifre yenileme bağlantısı e-postana gönderildi.");
    } catch (x) {
      setErr(message(x));
    }
  }

  if (status === "loading" && firebase().auth.currentUser)
    return (
      <main className={styles.screen}>
        <span className="wordmark" style={{ fontSize: 26 }}>risk avcısı<span>.</span></span>
        <p className="muted">Hesabın kontrol ediliyor…</p>
      </main>
    );

  if (status === "verify" && invite)
    return (
      <main className={styles.screen}>
        <span className="wordmark" style={{ fontSize: 26 }}>risk avcısı<span>.</span></span>
        <span className="eyebrow">Davetin var</span>
        <h1>{invite.orgName} seni bekliyor.</h1>
        <p className="muted" style={{ margin: 0 }}>
          {invite.invitedByName} seni ekibe davet etti. Katılmak için <b style={{ color: "var(--ink)" }}>{myEmail}</b> adresine gönderdiğimiz
          bağlantıya tıklayıp e-postanı doğrula, sonra aşağıdaki düğmeye bas. Gelen kutunda yoksa gereksiz (spam) klasörüne bak.
        </p>
        {info && <p role="status">{info}</p>}
        {err && <p className="signal" role="alert">{err}</p>}
        <button type="button" className="btn btn-signal" onClick={async () => { setErr(null); await refresh(); if (!firebase().auth.currentUser?.emailVerified) setErr("E-posta henüz doğrulanmamış görünüyor."); }}>
          Doğruladım, devam et
        </button>
        <div className={styles.links}>
          <button
            type="button"
            onClick={async () => {
              const u = firebase().auth.currentUser;
              if (!u) return;
              try { await sendEmailVerification(u); setInfo("Doğrulama e-postası yeniden gönderildi."); } catch { setErr("Çok sık denendi; birkaç dakika sonra tekrar dene."); }
            }}
          >
            E-postayı yeniden gönder
          </button>
          <button type="button" onClick={() => void signOut()}>Çıkış yap</button>
        </div>
      </main>
    );

  if (status === "error")
    return (
      <main className={styles.screen}>
        <span className="wordmark" style={{ fontSize: 26 }}>risk avcısı<span>.</span></span>
        <h1>Bağlantı sorunu</h1>
        <p className="signal" role="alert">{error}</p>
        <button type="button" className="btn btn-ink" onClick={() => void refresh()}>Tekrar dene</button>
        <div className={styles.links}>
          <button type="button" onClick={() => void signOut()}>Çıkış yap</button>
        </div>
      </main>
    );

  return (
    <main className={styles.screen}>
      <Link href="/" className="wordmark" style={{ fontSize: 26 }}>risk avcısı<span>.</span></Link>
      <h1>{mode === "giris" ? "Giriş yap" : "Hesap oluştur"}</h1>
      <form onSubmit={submit} className={styles.form}>
        {mode === "kayit" && (
          <label>
            <span className="label">Ad soyad</span>
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
          </label>
        )}
        <label>
          <span className="label">E-posta</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label>
          <span className="label">Şifre</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "giris" ? "current-password" : "new-password"}
            minLength={6}
            required
          />
        </label>
        {err && <p className="signal" role="alert">{err}</p>}
        {info && <p role="status">{info}</p>}
        <button type="submit" className="btn btn-signal" disabled={busy}>
          {busy ? "Bekle…" : mode === "giris" ? "Giriş yap" : "Hesabı oluştur"}
        </button>
      </form>
      <div className={styles.links}>
        <button type="button" onClick={() => setMode(mode === "giris" ? "kayit" : "giris")}>
          {mode === "giris" ? "Hesabın yok mu? Oluştur" : "Hesabın var mı? Giriş yap"}
        </button>
        {mode === "giris" && <button type="button" onClick={reset}>Şifremi unuttum</button>}
        <Link href="/demo">Giriş yapmadan tanıtımı gez</Link>
      </div>
    </main>
  );
}
