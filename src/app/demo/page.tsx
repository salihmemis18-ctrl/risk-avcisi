"use client";

import Link from "next/link";
import { useState } from "react";
import { enterDemo } from "@/data/mode";
import { roleLabel } from "@/core/terms";
import type { Role, SegmentId } from "@/core/types";
import { DEMO_ROLES_FOR } from "@/components/session";
import s from "./demo.module.css";

const TYPES: { id: SegmentId; t: string; d: string }[] = [
  { id: "okul", t: "Okul", d: "Örnek Koleji · 3 kampüs, sınıflar, öğretmen ve veli ekranları" },
  { id: "kurum", t: "Şirket / holding", d: "Örnek Holding · genel merkez, fabrika, lojistik deposu" },
  { id: "kobi", t: "KOBİ", d: "Örnek Lokanta · iki şube, sade kontrol listesi" },
  { id: "ev", t: "Ev / aile", d: "Yılmaz ailesi · evin hazırlığı, deprem anında aileye “iyiyim”" },
];

const DESC: Record<SegmentId, Partial<Record<Role, string>>> = {
  okul: {
    org_admin: "Kurucu ya da genel müdür. Bütün kampüsleri yan yana görür, ekibi ve ayarları yönetir.",
    site_admin: "Kendi kampüsünün puanı, açık bulgular, sorumlular. Deprem anında Nabız'ı başlatır, canlı panoyu izler.",
    assessor: "Sahayı gezer, maddeleri işaretler, fotoğraf çeker. Kritik bulguların kapanışını yerinde onaylar.",
    staff: "Deprem anında tek dokunuşla durumunu bildirir, sınıfının yoklamasını girer.",
    guardian: "Risk verisini görmez. Tatbikat ya da deprem anında çocuğunun sınıfının yoklamasını ve teslim yerini görür.",
  },
  kurum: {
    org_admin: "Holding ya da şirket yönetimi. Tüm lokasyonları karşılaştırır, en riskli yeri ve bütçe önceliğini görür.",
    site_admin: "Fabrika, depo ya da ofis sorumlusu. Kendi lokasyonunun bulgularını kapattırır, deprem anında panoyu izler.",
    assessor: "İSG uzmanı ya da danışman. Lokasyonları tarar, kritik bulguların kapanışını yerinde onaylar.",
    staff: "Deprem anında durumunu bildirir; birim sorumlusuysa biriminin yoklamasını girer.",
    guardian: "Çalışan yakını. Deprem anında yakınının çalıştığı birimin yoklamasını görür.",
  },
  kobi: {
    org_admin: "İşletme sahibi. Şubelerinin durumunu ve kapatılacak işleri tek ekranda görür.",
    site_admin: "Şube sorumlusu. Kendi şubesindeki eksikleri takip eder, tatbikatı başlatır.",
    staff: "Çalışan. Deprem anında durumunu bildirir, ekibinin yoklamasını girer.",
  },
  ev: {
    org_admin: "Aileyi kuran kişi. Evin hazırlık taramasını yapar, eksikleri ailedeki kişilere dağıtır.",
    staff: "Aile üyesi. Deprem anında “iyiyim” der, ailenin geri kalanının durumunu görür.",
    guardian: "Başka şehirdeki yakın. Deprem anında ailenin durumunu görür, kendisi de bildirebilir.",
  },
};

const home = (r: Role) => (r === "guardian" || r === "staff" ? "/nabiz" : r === "assessor" ? "/saha" : "/panel");

export default function DemoPage() {
  const [seg, setSeg] = useState<SegmentId | null>(null);

  function go(role: Role) {
    if (!seg) return;
    enterDemo();
    try {
      window.localStorage.setItem("ra.demo.seg", seg);
      window.localStorage.setItem("ra.role", role);
    } catch {
      /* depolama kapalı */
    }
    window.location.href = home(role);
  }

  return (
    <main className={s.page}>
      <Link href="/" className="wordmark">risk avcısı<span>.</span></Link>
      {!seg ? (
        <>
          <header>
            <span className="label">Tanıtım · 1/2</span>
            <h1>Kimin için bakıyorsun?</h1>
            <p>Her kurum türü kendi diliyle, kendi örneğiyle açılır. Giriş gerekmez; yaptığın her şey yalnızca bu cihazda kalır.</p>
          </header>
          <ul className={s.grid}>
            {TYPES.map((x) => (
              <li key={x.id}>
                <button type="button" onClick={() => setSeg(x.id)}>
                  <b>{x.t}</b>
                  <span>{x.d}</span>
                  <i>Seç →</i>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <header>
            <span className="label">Tanıtım · 2/2 · {TYPES.find((x) => x.id === seg)!.t}</span>
            <h1>Kimin gözünden bakmak istersin?</h1>
            <p>İçerideyken en üstteki şeritten rolü ve kurum türünü değiştirebilirsin.</p>
            <button type="button" className={s.back} onClick={() => setSeg(null)}>← Kurum türünü değiştir</button>
          </header>
          <ul className={s.grid}>
            {DEMO_ROLES_FOR[seg].map((r) => (
              <li key={r}>
                <button type="button" onClick={() => go(r)}>
                  <b>{roleLabel(r, seg)}</b>
                  <span>{DESC[seg][r]}</span>
                  <i>Bu gözle aç →</i>
                </button>
              </li>
            ))}
          </ul>
          <p className={s.foot}>
            Deprem anını görmek için Nabız ekranında “Tatbikatı başlat”a bas; örnek kişilerin cevapları birkaç saniyede gelir.
          </p>
        </>
      )}
    </main>
  );
}
