"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { TERMS } from "@/core/terms";
import type { Membership } from "@/data/firebase-repo";
import { allowed } from "./AuthProvider";
import s from "@/app/app.module.css";

/** Kurumda gösterilecek tarama yoksa ne yapılacağını söyler; hiçbir zaman sonsuz "yükleniyor" kalmaz. */
export function EmptyOrg({ m }: { m: Membership }) {
  const t = TERMS[m.segment];
  return (
    <div className={s.empty}>
      <b>Henüz gösterilecek tarama yok.</b>
      {allowed(m, "org.manage")
        ? `Önce bir ${t.site} ekle, sonra saha taramasına başla.`
        : allowed(m, "saha.answer")
          ? "Saha taramasına başlayınca puanlar burada görünecek."
          : `Sana atanmış ${t.site} yok ya da henüz taranmadı. Yöneticine haber ver.`}
      <div className={s.actions} style={{ justifyContent: "center", marginTop: 16 }}>
        {allowed(m, "org.manage") && <Link href="/kurum" className="btn btn-ink">{t.Site} ekle</Link>}
        {allowed(m, "saha.answer") && <Link href="/saha" className="btn btn-signal">Saha taramasına başla</Link>}
      </div>
    </div>
  );
}

/** Bu ekran rolüne kapalıysa uygun ekrana yönlendirir. */
export function Redirect({ to }: { to: string }) {
  const router = useRouter();
  useEffect(() => {
    router.replace(to);
  }, [router, to]);
  return <p className="muted">Yönlendiriliyor…</p>;
}
