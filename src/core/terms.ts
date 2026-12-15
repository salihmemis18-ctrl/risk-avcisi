// Kurum türüne göre kelimeler. Okulda "kampüs", holdingde "lokasyon", KOBİ'de "şube", evde "ev".

import type { Role, SegmentId } from "./types";

export interface Terms {
  site: string; // tekil, küçük harf
  sites: string; // çoğul, küçük harf
  Site: string; // tekil, başı büyük
  Sites: string;
  org: string;
  /** Kurumun kendisi, başı büyük: "Okul", "Şirket". */
  Org: string;
  roles: Partial<Record<Role, string>>;
  /** Nabız yoklama birimi: okulda sınıf, şirkette birim/kat, KOBİ'de ekip, evde yok. */
  group: string;
  Group: string;
  groups: string;
  /** Birimde sayılan kişiler. */
  people: string;
  /** Birimin başındaki kişi (yoklamayı giren). */
  leader: string;
  /** Yakın teslimi / buluşma noktası etiketi. */
  pickup: string;
  /** Kriz anında "aramayın" uyarısı. */
  noCall: string;
  /** Davet e-postası örneği. */
  emailHint: string;
  /** Örnek birim adları. */
  groupExample: string;
  /** Olayı başlatan, işleri dağıtan kişi: "Yönetici", evde "Aile yöneticisi". */
  admin: string;
  /** Kişiler topluluğu: "Ekip", evde "Aile". */
  Team: string;
  /** Özet ekranının adı. */
  summary: string;
  /** Taramayı yapan kişi. */
  scanner: string;
}

export const BASE_ROLES: Record<Role, string> = {
  platform_admin: "Risk Avcısı ekibi",
  org_admin: "Kurum yöneticisi",
  site_admin: "Kampüs müdürü",
  assessor: "Değerlendirici",
  staff: "Öğretmen",
  guardian: "Veli",
};

export const TERMS: Record<SegmentId, Terms> = {
  okul: {
    site: "kampüs", sites: "kampüsler", Site: "Kampüs", Sites: "Kampüsler", org: "okul", Org: "Okul", roles: {},
    group: "sınıf", Group: "Sınıf", groups: "sınıflar", people: "öğrenci", leader: "Öğretmen",
    pickup: "Veli teslim noktası", noCall: "Lütfen okulu aramayın; hatlar acil durumlar için açık kalsın.",
    emailHint: "ornek@okul.k12.tr", groupExample: "3-B, 4-A",
    admin: "Yönetici", Team: "Ekip", summary: "Yönetici özeti", scanner: "değerlendirici",
  },
  kurum: {
    site: "lokasyon", sites: "lokasyonlar", Site: "Lokasyon", Sites: "Lokasyonlar", org: "şirket", Org: "Şirket",
    roles: { org_admin: "Şirket yöneticisi", site_admin: "Lokasyon sorumlusu", staff: "Çalışan", guardian: "Çalışan yakını" },
    group: "birim", Group: "Birim", groups: "birimler", people: "kişi", leader: "Birim sorumlusu",
    pickup: "Buluşma noktası", noCall: "Lütfen şirketi aramayın; hatlar acil durumlar için açık kalsın.",
    emailHint: "ad.soyad@sirket.com.tr", groupExample: "Muhasebe, 3. kat",
    admin: "Yönetici", Team: "Ekip", summary: "Yönetici özeti", scanner: "değerlendirici",
  },
  kobi: {
    site: "şube", sites: "şubeler", Site: "Şube", Sites: "Şubeler", org: "işletme", Org: "İşletme",
    roles: { org_admin: "İşletme sahibi", site_admin: "Şube sorumlusu", staff: "Çalışan", guardian: "Çalışan yakını" },
    group: "ekip", Group: "Ekip", groups: "ekipler", people: "kişi", leader: "Ekip sorumlusu",
    pickup: "Buluşma noktası", noCall: "Lütfen işletmeyi aramayın; hatlar acil durumlar için açık kalsın.",
    emailHint: "ad@isletme.com", groupExample: "Salon, Mutfak",
    admin: "İşletme sahibi", Team: "Ekip", summary: "İşletme özeti", scanner: "işletme sahibi",
  },
  ev: {
    site: "ev", sites: "evler", Site: "Ev", Sites: "Evler", org: "aile", Org: "Aile",
    roles: { org_admin: "Aile yöneticisi", site_admin: "Ev sorumlusu", staff: "Aile üyesi", guardian: "Yakın" },
    group: "oda", Group: "Oda", groups: "odalar", people: "kişi", leader: "Aile üyesi",
    pickup: "Buluşma yeri", noCall: "Hatları meşgul etmemek için önce mesajla haber verin.",
    emailHint: "ad@ornek.com", groupExample: "",
    admin: "Aile yöneticisi", Team: "Aile", summary: "Aile özeti", scanner: "aile yöneticisi",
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

/** Yoklama birimi (sınıf/birim) kullanan kurum türleri. Evde birim yoktur. */
export const usesGroups = (segment: SegmentId) => segment !== "ev";
