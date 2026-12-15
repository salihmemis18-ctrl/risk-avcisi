"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { TERMS } from "@/core/terms";
import { areasFor, itemsFor } from "@/core/checklist";
import type { Membership } from "@/data/firebase-repo";
import { allowed } from "./AuthProvider";
import s from "@/app/app.module.css";

/** Kurumda gösterilecek tarama yoksa ne yapılacağını söyler; hiçbir zaman sonsuz "yükleniyor" kalmaz. */
export function EmptyOrg({ m }: { m: Membership }) {
  const t = TERMS[m.segment];
  const n = itemsFor(m.segment).length;
  const scan = allowed(m, "saha.answer");
  return (
    <div className={s.empty}>
      <b>{scan ? (m.segment === "ev" ? "Evinizin hazırlığını ölçmeye başlayın." : "İlk taramayla başlayın.") : "Henüz gösterilecek tarama yok."}</b>
      {scan
        ? `${areasFor(m.segment).length} alanda ${n} soru, yaklaşık ${Math.round((n * 0.9) / 5) * 5} dakika. Her soruda neye bakacağınız yazar; bilmediğiniz yerde “Şu an bakamıyorum” deyip geçebilirsiniz.`
        : `Sana atanmış ${t.site} yok ya da henüz taranmadı. ${t.admin}${m.segment === "ev" || m.segment === "kobi" ? "ne" : "ye"} haber ver.`}
      <div className={s.actions} style={{ justifyContent: "center", marginTop: 16, flexWrap: "wrap" }}>
        {scan && <Link href="/saha" className="btn btn-signal">Taramaya başla</Link>}
        {allowed(m, "org.manage") && <Link href="/kurum" className="btn">{t.Site} ekle</Link>}
        <Link href="/rehber" className="btn">Önce rehberi oku</Link>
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
