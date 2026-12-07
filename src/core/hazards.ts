// Konum tehlikesi: sınıflama ve etiketler. Saf fonksiyonlar, test edilir.

import type { HazardCode, HazardLevel } from "./types";

export const HAZARD_LABEL: Record<HazardCode, string> = {
  FL: "Nehir taşkını",
  UF: "Kentsel sel",
  CF: "Kıyı taşkını",
  LS: "Heyelan",
  TS: "Tsunami",
  DG: "Su kıtlığı",
  EH: "Aşırı sıcak",
  WF: "Orman ve arazi yangını",
};

export const HAZARD_ORDER: HazardCode[] = ["FL", "UF", "LS", "WF", "EH", "DG", "CF", "TS"];

export const LEVEL_TR: Record<HazardLevel, string> = {
  HIG: "Yüksek",
  MED: "Orta",
  LOW: "Düşük",
  VLO: "Çok düşük",
  "no-data": "Veri yok",
};

export const LEVEL_RANK: Record<HazardLevel, number> = { HIG: 3, MED: 2, LOW: 1, VLO: 0, "no-data": -1 };

/**
 * TDTH 475 yıllık PGA değerini anlaşılır bir sınıfa çevirir.
 * Aralıklar, 1996 Deprem Bölgeleri Haritası'nın ivme aralıklarıdır (1. derece ≥ 0,40 g ...).
 * Bu bir Risk Avcısı sınıflamasıdır; resmi bir derece değildir.
 */
export function pgaClass(pga: number): { label: string; zone: number; level: "HIG" | "MED" | "LOW" | "VLO" } {
  if (!Number.isFinite(pga) || pga < 0) throw new Error("Geçersiz PGA");
  if (pga >= 0.4) return { label: "Çok yüksek", zone: 1, level: "HIG" };
  if (pga >= 0.3) return { label: "Yüksek", zone: 2, level: "HIG" };
  if (pga >= 0.2) return { label: "Orta", zone: 3, level: "MED" };
  if (pga >= 0.1) return { label: "Düşük", zone: 4, level: "LOW" };
  return { label: "Çok düşük", zone: 5, level: "VLO" };
}

/** ThinkHazard araması için Türkçe karakterleri sadeleştirir. */
export function foldTr(s: string): string {
  return s
    .trim()
    .replace(/İ/g, "I").replace(/ı/g, "i")
    .replace(/[Şş]/g, (c) => (c === "Ş" ? "S" : "s"))
    .replace(/[Ğğ]/g, (c) => (c === "Ğ" ? "G" : "g"))
    .replace(/[Üü]/g, (c) => (c === "Ü" ? "U" : "u"))
    .replace(/[Öö]/g, (c) => (c === "Ö" ? "O" : "o"))
    .replace(/[Çç]/g, (c) => (c === "Ç" ? "C" : "c"))
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export const THINKHAZARD_CREDIT = "ThinkHazard! (GFDRR, Dünya Bankası), CC BY";
export const TDTH_CREDIT = "AFAD Türkiye Deprem Tehlike Haritası (TDTH)";
