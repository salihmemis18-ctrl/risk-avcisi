"use client";

// Tanıtım sayfasının giriş görseli: kendi kendine dönen 3B kampüs ve üzerinde örnek okumalar.

import dynamic from "next/dynamic";
import { defaultBuilding, cellKey } from "@/core/building";
import type { CellInfo } from "@/components/Building3D";
import s from "@/app/landing.module.css";

const Building3D = dynamic(() => import("@/components/Building3D"), {
  ssr: false,
  loading: () => <div className={s.twinLoading}>3B tesis hazırlanıyor…</div>,
});

const BUILDING = defaultBuilding("okul");
const CELLS: Record<string, CellInfo> = {
  [cellKey(0, 1)]: { level: "kritik", count: 1, hot: true },
  [cellKey(1, 0)]: { level: "yuksek", count: 2, hot: false },
  [cellKey(2, -1)]: { level: "orta", count: 1, hot: false },
  [cellKey(4, -1)]: { level: "dusuk", count: 1, hot: false },
};

export default function HeroTwin() {
  return (
    <div className={s.twin} aria-label="Örnek görünüm: SİPER dijital tesis" role="img">
      <div className={s.twinBar}>
        <span className={s.twinDots} aria-hidden="true"><i /><i /><i /></span>
        <span>SİPER · Dijital tesis</span>
        <em>Örnek görünüm</em>
      </div>
      <div className={s.twinStage}>
        <Building3D building={BUILDING} home={false} cells={CELLS} selected={null} shaking={false} dim={false} onPick={() => {}} interactive={false} backdrop="#121315" />
        <div className={`${s.chip} ${s.chipA}`}>
          <span className={s.chipDotK} />
          <div><b>Kritik · A blok 1. kat</b><small>Acil çıkış kilitli</small></div>
        </div>
        <div className={`${s.chip} ${s.chipB}`}>
          <small>Deprem senaryosu</small>
          <b>Hazırlık %64</b>
          <span className={s.chipBar}><i style={{ width: "64%" }} /></span>
        </div>
        <div className={`${s.chip} ${s.chipC}`}>
          <span className={s.chipSpark} aria-hidden="true">✦</span>
          <div><b>Önce tahliye zinciri</b><small>Tek zayıf halka: kaçış yolu</small></div>
        </div>
      </div>
    </div>
  );
}
