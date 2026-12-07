"use client";

import { useState } from "react";
import s from "./form.module.css";

type State = "idle" | "sending" | "done" | "error";

export default function PilotForm() {
  const [state, setState] = useState<State>("idle");
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const data = {
      ad: String(f.get("ad") ?? "").trim(),
      kurum: String(f.get("kurum") ?? "").trim(),
      tur: String(f.get("tur") ?? "okul"),
      telefon: String(f.get("telefon") ?? "").trim(),
      eposta: String(f.get("eposta") ?? "").trim(),
      not: String(f.get("not") ?? "").trim().slice(0, 1000),
    };
    if (!f.get("kvkk")) return setErr("Devam etmek için aydınlatma metnini onaylayın.");
    if (data.ad.length < 2 || data.kurum.length < 2) return setErr("Adınızı ve kurumunuzu yazın.");
    if (!data.telefon && !data.eposta) return setErr("Size ulaşabilmemiz için telefon ya da e-posta yazın.");
    setErr(null);
    setState("sending");
    try {
      if (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
        const [{ addDoc, collection }, { firebase }] = await Promise.all([
          import("firebase/firestore"),
          import("@/data/firebase-repo"),
        ]);
        await Promise.race([
          addDoc(collection(firebase().db, "basvurular"), { ...data, createdAt: new Date().toISOString() }),
          new Promise((_, r) => setTimeout(() => r(new Error("timeout")), 12_000)),
        ]);
      }
      setState("done");
    } catch {
      setState("error");
      setErr("Başvuru gönderilemedi. Biraz sonra tekrar deneyin.");
    }
  }

  if (state === "done")
    return (
      <div className={s.done} role="status">
        <strong>Başvurunuz alındı.</strong>
        <p>İki iş günü içinde sizi arayacağız.</p>
      </div>
    );

  return (
    <form className={s.form} onSubmit={submit} noValidate>
      <div className={s.two}>
        <label><span>Ad soyad</span><input name="ad" autoComplete="name" required /></label>
        <label><span>Kurum</span><input name="kurum" autoComplete="organization" required /></label>
      </div>
      <label>
        <span>Kurum türü</span>
        <select name="tur" defaultValue="okul">
          <option value="okul">Okul / kolej</option>
          <option value="kurum">Kurum / holding</option>
          <option value="kobi">KOBİ / işletme</option>
          <option value="diger">Diğer</option>
        </select>
      </label>
      <div className={s.two}>
        <label><span>Telefon</span><input name="telefon" type="tel" autoComplete="tel" inputMode="tel" /></label>
        <label><span>E-posta</span><input name="eposta" type="email" autoComplete="email" /></label>
      </div>
      <label><span>Not (isteğe bağlı)</span><textarea name="not" rows={3} placeholder="Kampüs sayısı, öğrenci sayısı, aklınızdaki soru…" /></label>
      <label className={s.check}>
        <input type="checkbox" name="kvkk" />
        <span>Bilgilerimin yalnızca pilot başvurusu için iletişim amacıyla işlenmesini kabul ediyorum. <a href="/gizlilik" target="_blank" rel="noreferrer">Aydınlatma metni</a></span>
      </label>
      {err && <p className={s.err} role="alert">{err}</p>}
      <button type="submit" disabled={state === "sending"}>{state === "sending" ? "Gönderiliyor…" : "Başvuruyu gönder"}</button>
    </form>
  );
}
