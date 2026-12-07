"use client";

import Link from "next/link";
import { enterDemo } from "@/data/mode";
import type { Role } from "@/core/types";
import s from "./demo.module.css";

const ROLES: { role: Role; t: string; d: string; to: string }[] = [
  { role: "org_admin", t: "Kurum yöneticisi", d: "Kurucu, genel müdür, holding. Bütün kampüsleri yan yana görür, ekip ve kurum ayarlarını yönetir.", to: "/panel" },
  { role: "site_admin", t: "Kampüs müdürü", d: "Kendi kampüsünün puanı, açık bulgular, sorumlular. Deprem anında Nabız'ı başlatır, canlı panoyu izler.", to: "/panel" },
  { role: "assessor", t: "Değerlendirici", d: "Sahayı gezer, maddeleri tek tek işaretler, fotoğraf çeker. Kritik bulguların kapanışını yerinde onaylar.", to: "/saha" },
  { role: "staff", t: "Öğretmen / çalışan", d: "Deprem anında tek dokunuşla “güvendeyim” der, sınıfının yoklamasını girer. Kendisine verilen işe “başladık” der.", to: "/nabiz" },
  { role: "guardian", t: "Veli", d: "Risk verisini görmez. Deprem ya da tatbikat anında çocuğunun sınıfının yoklamasını ve teslim yerini görür.", to: "/nabiz" },
];

export default function DemoPage() {
  function go(role: Role, to: string) {
    enterDemo();
    try {
      window.localStorage.setItem("ra.role", role);
    } catch {
      /* depolama kapalı */
    }
    window.location.href = to;
  }

  return (
    <main className={s.page}>
      <Link href="/" className="wordmark">risk avcısı<span>.</span></Link>
      <header>
        <span className="label">Tanıtım</span>
        <h1>Kimin gözünden bakmak istersin?</h1>
        <p>
          Örnek Koleji’nin üç kampüsüyle hazır bir tanıtım. Giriş gerekmez; yaptığın her şey yalnızca bu cihazda kalır.
          İçerideyken en üstteki şeritten rol değiştirebilirsin.
        </p>
      </header>
      <ul className={s.grid}>
        {ROLES.map((r) => (
          <li key={r.role}>
            <button type="button" onClick={() => go(r.role, r.to)}>
              <b>{r.t}</b>
              <span>{r.d}</span>
              <i>Bu gözle aç →</i>
            </button>
          </li>
        ))}
      </ul>
      <p className={s.foot}>
        Tatbikatı denemek için Nabız ekranında “Tatbikatı başlat”a bas; örnek öğretmenlerin cevapları ve sınıf yoklamaları birkaç saniyede gelir.
      </p>
    </main>
  );
}
