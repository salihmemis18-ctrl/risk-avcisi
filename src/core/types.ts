// Risk Avcısı — çekirdek tipler.
// Bu dosya hiçbir altyapıya (Firebase, tarayıcı) bağlı değildir.

/** Kurum türü: aynı yöntem, farklı kapsam. */
export type SegmentId = "okul" | "kurum" | "kobi" | "ev";

/** Kullanıcı rolleri. Yetkiler firestore.rules ile aynı tutulur. */
export type Role =
  | "platform_admin" // Risk Avcısı ekibi
  | "org_admin" // genel müdür, holding güvenlik müdürü
  | "site_admin" // kampüs / şube müdürü
  | "assessor" // değerlendirici (saha taraması yapar)
  | "staff" // öğretmen, çalışan
  | "guardian"; // veli

export type AreaId =
  | "cevre"
  | "bina"
  | "erisim"
  | "yangin"
  | "afet"
  | "acil"
  | "teknik"
  | "koruma"
  | "siber"
  | "saglik"
  | "haberlesme"
  | "sureklilik";

export interface Area {
  id: AreaId;
  no: number;
  name: string;
  /** Genel puandaki ağırlık. Varsayılan 1. */
  weight: number;
  /** Hangi segmentlerde değerlendirilir. */
  segments: SegmentId[];
}

/** 1 = çok düşük … 5 = çok yüksek */
export type Scale = 1 | 2 | 3 | 4 | 5;

export interface ChecklistItem {
  id: string; // ör. "yangin.04"
  area: AreaId;
  question: string;
  /** Dayanak: yönetmelik, rehber, standart. */
  basis: string;
  /** "Uygun değil" denirse önerilen olasılık ve şiddet. Değerlendirici değiştirebilir. */
  defaultLikelihood: Scale;
  defaultSeverity: Scale;
  segments: SegmentId[];
}

/** Uygun 2 · Kısmen 1 · Uygun değil 0 · Kapsam dışı (puana girmez) */
/** kontrol_edilemedi: sahada bakılamadı (kilitli oda vb.); nedeni nota yazılır, tamamlanmaya sayılmaz. */
export type AnswerStatus = "uygun" | "kismen" | "uygun_degil" | "kapsam_disi" | "kontrol_edilemedi";

export interface Answer {
  itemId: string;
  status: AnswerStatus;
  likelihood?: Scale;
  severity?: Scale;
  note?: string;
  photoIds?: string[];
  /** Sahada çekilen fotoğraf (küçültülmüş JPEG, data URL). */
  photo?: string;
  answeredAt: string; // ISO
  answeredBy: string; // kullanıcı id
  /** Bir risk bildiriminden bulguya çevrildiyse bildirimin id'si. */
  fromReport?: string;
  /** Bulgunun yeri: blok, kat, oda (ör. "B blok 2. kat"). SİPER aynı yerdeki bulguları birlikte okur. */
  zone?: string;
}

export type RiskLevel = "kritik" | "yuksek" | "orta" | "dusuk";

/** dogrulama: kritik bulgu kapatıldı, ikinci bir kişinin onayını bekliyor. */
export type FindingState = "acik" | "devam" | "dogrulama" | "kapandi";
export type CostBand = "dusuk" | "orta" | "yuksek";

export interface Finding {
  id: string;
  itemId: string;
  area: AreaId;
  title: string;
  level: RiskLevel;
  score: number; // olasılık × şiddet
  dueDays: number | null;
  openedAt: string;
  dueAt: string | null;
  state: FindingState;
  owner?: string;
  closedAt?: string;
  /** Kapanış kanıtı (fotoğraf, belge). Kanıtsız kapanış kabul edilmez. */
  evidenceIds?: string[];
  /** Değerlendiricinin sorduğu soru (bulgu cümlesi `title`'dadır). */
  question: string;
  /** Sahada girilen yer bilgisi. */
  zone?: string;
  note?: string;
  /** Kayıtlı takip bilgisi (sorumlu, kanıt). */
  record?: FindingRecord;
}

/** Bulgunun takip kaydı. Kampüs başına, madde id'si ile saklanır. */
export interface FindingRecord {
  state: FindingState;
  owner?: string;
  startedAt?: string;
  closedAt?: string;
  closedBy?: string;
  /** Kapanışta zorunlu: ne yapıldı? */
  evidenceNote?: string;
  /** Kapanış fotoğrafı. Demoda küçük JPEG (data URL), canlıda Storage yolu. */
  evidencePhoto?: string;
  closedByUid?: string;
  /** Kritik bulguda kapatan kişiden farklı biri onaylar. */
  verifiedAt?: string;
  verifiedBy?: string;
  verifiedByUid?: string;
  /** Doğrulayan yetersiz bulup geri gönderdiyse nedeni. */
  returnNote?: string;
  /** Tahmini maliyet aralığı: yönetim önceliklendirmesi için. */
  cost?: CostBand;
}

export type CertificateLevel = "yok" | "temel" | "ileri" | "ornek";

export interface Assessment {
  id: string;
  orgId: string;
  siteId: string;
  segment: SegmentId;
  assessorId: string;
  startedAt: string;
  completedAt?: string;
  answers: Record<string, Answer>;
}

/** Belge seviyesi için puan dışı kanıtlar. */
export interface SiteEvidence {
  lastDrillAt?: string; // son tatbikat
  nabizTestedAt?: string; // Nabız yoklaması en son ne zaman test edildi
}

export interface Org {
  id: string;
  name: string;
  segment: SegmentId;
}

export interface Site {
  id: string;
  orgId: string;
  name: string;
  province?: string;
  district?: string;
  headcount?: number;
  hazards?: SiteHazards;
  /** QR afişinin geçerli anahtarı. */
  reportToken?: string;
  /** Bina hazırlık modeli: bloklar ve katları (yapısal bilgi değildir). */
  building?: Building;
}

/** Sade bina modeli: bulguları yerine oturtmak için. Yapısal analiz verisi içermez. */
export interface Building {
  blocks: { name: string; floors: string[] }[];
}

/** ThinkHazard (GFDRR) seviye kodları. */
export type HazardLevel = "HIG" | "MED" | "LOW" | "VLO" | "no-data";
/** Depremi ThinkHazard'dan almıyoruz; resmi kaynak AFAD TDTH. */
export type HazardCode = "FL" | "UF" | "CF" | "LS" | "TS" | "DG" | "EH" | "WF";

export interface SiteHazards {
  /** ThinkHazard idari bölge sonucu (CC-BY, GFDRR). */
  thinkhazard?: { code: number; name: string; levels: Partial<Record<HazardCode, HazardLevel>>; fetchedAt: string };
  /** AFAD TDTH'den değerlendiricinin girdiği 475 yıllık PGA (g). */
  pga475?: number;
  pgaEnteredAt?: string;
}


// ---- Nabız ----------------------------------------------------------------

export type NabizKind = "tatbikat" | "gercek";
export type NabizStatus = "guvende" | "yardim" | "mahsur";

export interface NabizEvent {
  id: string;
  kind: NabizKind;
  title: string;
  startedAt: string;
  startedBy: string;
  startedByName: string;
  active: boolean;
  endedAt?: string;
  /** Hangi kampüsler. Boşsa tüm kurum. */
  siteIds: string[];
}

export interface NabizResponse {
  uid: string;
  name: string;
  role: Role;
  status: NabizStatus;
  at: string;
  note?: string;
  siteIds: string[];
  /** Nerede: toplanma alanı, bina içi vb. */
  place?: string;
  /** Neye ihtiyacı var: yaralı, ilk yardım… */
  needs?: string[];
}

/** Öğretmenin sınıf yoklaması. Veli bunu görür. */
export interface ClassReport {
  id: string; // `${siteId}__${className}`
  siteId: string;
  className: string;
  present: number;
  total: number;
  /** Teslim noktası: "Kapı B" gibi. */
  pickup?: string;
  teacher: string;
  at: string;
}

/** "Bir risk gördüm": çalışanın ya da QR okutan herkesin bildirdiği risk. */
export type ReportState = "yeni" | "bulgu" | "cozuldu" | "risk_degil";

export interface RiskReport {
  id: string;
  orgId: string;
  siteId: string;
  /** Nerede: kat, oda, koridor. */
  place: string;
  text: string;
  area?: AreaId;
  photo?: string;
  /** Giriş yapmış bildirende dolu; QR ile adsız bildirimde boş. */
  reporterUid?: string;
  reporterName?: string;
  via: "uygulama" | "qr";
  createdAt: string;
  state: ReportState;
  handledBy?: string;
  handledAt?: string;
  handleNote?: string;
  /** Bulguya çevrildiyse bağlandığı kontrol maddesi. */
  itemId?: string;
}

/** QR afişinin herkese açık kartı: anahtarı bilen, o yer için bildirim yapabilir. */
export interface QrCard {
  token: string;
  orgId: string;
  siteId: string;
  orgName: string;
  siteName: string;
  segment: SegmentId;
}
