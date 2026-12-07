// Kurum türüne göre kelimeler. Okulda "kampüs", holdingde "lokasyon", KOBİ'de "şube", evde "ev".

import type { Role, SegmentId } from "./types";

export interface Terms {
  site: string; // tekil, küçük harf
  sites: string; // çoğul, küçük harf
  Site: string; // tekil, başı büyük
  Sites: string;
  org: string;
  roles: Partial<Record<Role, string>>;
}

const BASE_ROLES: Record<Role, string> = {
  platform_admin: "Risk Avcısı ekibi",
  org_admin: "Kurum yöneticisi",
  site_admin: "Kampüs müdürü",
  assessor: "Değerlendirici",
  staff: "Öğretmen",
  guardian: "Veli",
};

export const TERMS: Record<SegmentId, Terms> = {
  okul: { site: "kampüs", sites: "kampüsler", Site: "Kampüs", Sites: "Kampüsler", org: "okul", roles: {} },
  kurum: {
    site: "lokasyon", sites: "lokasyonlar", Site: "Lokasyon", Sites: "Lokasyonlar", org: "kurum",
    roles: { site_admin: "Lokasyon sorumlusu", staff: "Çalışan", guardian: "Çalışan yakını" },
  },
  kobi: {
    site: "şube", sites: "şubeler", Site: "Şube", Sites: "Şubeler", org: "işletme",
    roles: { org_admin: "İşletme sahibi", site_admin: "Şube sorumlusu", staff: "Çalışan", guardian: "Çalışan yakını" },
  },
  ev: {
    site: "ev", sites: "evler", Site: "Ev", Sites: "Evler", org: "aile",
    roles: { org_admin: "Aile yöneticisi", site_admin: "Ev sorumlusu", staff: "Aile üyesi", guardian: "Yakın" },
  },
};

export function roleLabel(role: Role, segment: SegmentId = "okul"): string {
  return TERMS[segment].roles[role] ?? BASE_ROLES[role];
}

/** Davet edilebilecek roller, kurum türüne göre. */
export function invitableRoles(segment: SegmentId): Role[] {
  if (segment === "ev") return ["staff", "guardian"];
  return ["org_admin", "site_admin", "assessor", "staff", "guardian"];
}
