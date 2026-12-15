// Risk Avcısı kontrol listesi — sürüm 0.1 (çekirdek maddeler).
// Tam liste (200+ madde) bu yapıya eklenerek büyür; madde id'leri asla değiştirilmez,
// kaldırılan madde "retired" listesine taşınır ki eski raporlar bozulmasın.

import type { Area, AreaId, ChecklistItem, Scale, SegmentId } from "./types";
import { areaNameFor, variant } from "./variants";

const ALL: SegmentId[] = ["okul", "kurum", "kobi", "ev"];
const ORG: SegmentId[] = ["okul", "kurum", "kobi"];
const BIG: SegmentId[] = ["okul", "kurum"];

export const CHECKLIST_VERSION = "0.2.0";

export const AREAS: Area[] = [
  { id: "cevre", no: 1, name: "Çevre ve konum", weight: 1, segments: ALL },
  { id: "bina", no: 2, name: "Bina ve yapı", weight: 1.25, segments: ALL },
  { id: "erisim", no: 3, name: "Giriş ve erişim kontrolü", weight: 1, segments: ALL },
  { id: "yangin", no: 4, name: "Yangın", weight: 1.5, segments: ALL },
  { id: "afet", no: 5, name: "Deprem ve afet", weight: 1.5, segments: ALL },
  { id: "acil", no: 6, name: "Acil durum planı ve tatbikat", weight: 1.25, segments: ALL },
  { id: "teknik", no: 7, name: "Elektrik, gaz ve teknik tesisat", weight: 1, segments: ALL },
  { id: "koruma", no: 8, name: "Çocuk ve kişi koruma", weight: 1.25, segments: ["okul", "kurum"] },
  { id: "siber", no: 9, name: "Siber güvenlik ve veri", weight: 1, segments: ALL },
  { id: "saglik", no: 10, name: "Sağlık, ilk yardım ve hijyen", weight: 1, segments: ALL },
  { id: "haberlesme", no: 11, name: "Acil durum haberleşmesi", weight: 1.25, segments: ALL },
  { id: "sureklilik", no: 12, name: "İş sürekliliği ve toparlanma", weight: 1, segments: ORG },
];

type Row = [
  n: number,
  question: string,
  basis: string,
  likelihood: 1 | 2 | 3 | 4 | 5,
  severity: 1 | 2 | 3 | 4 | 5,
  segments?: SegmentId[],
];

const ROWS: Record<AreaId, Row[]> = {
  cevre: [
    [1, "Bina çevresinde trafik, yaya ve servis araçları ayrılmış mı?", "Okul servis araçları yönetmeliği", 3, 4, BIG],
    [2, "Akaryakıt istasyonu, kimyasal depo, yüksek gerilim hattı gibi tehlikeli tesislere mesafe güvenli mi?", "Mekânsal Planlar Yapım Yönetmeliği", 2, 5],
    [3, "Bina dere yatağı, taşkın alanı ve heyelan bölgesinin dışında mı?", "AFAD tehlike haritaları", 2, 5],
    [4, "Toplanma alanı belirli, yeterli büyüklükte ve tabelalı mı?", "Acil Durumlar Yönetmeliği", 3, 4],
    [5, "Çevre aydınlatması ve kör noktalar uygun mu?", "ISO 31000 risk değerlendirmesi", 3, 3, ORG],
  ],
  bina: [
    [1, "Binanın deprem performans değerlendirmesi yapılmış mı?", "Türkiye Bina Deprem Yönetmeliği 2018", 3, 5],
    [2, "Kolon, kiriş ve perde duvarlar gözle görülür hasardan (çatlak, rutubet, paslı demir) uzak mı?", "TBDY 2018", 2, 5],
    [3, "Merdiven korkulukları, pencere emniyetleri ve cam yüzeyler güvenli mi?", "İSG mevzuatı ve MEB İSG rehberi", 3, 4],
    [4, "Asma tavan, cephe kaplaması ve dış unsurlar düşme riskine karşı sabit mi?", "İSMEP yapısal olmayan riskler rehberi", 2, 4],
  ],
  erisim: [
    [1, "Tüm girişler kontrollü mü, ziyaretçi kaydı tutuluyor mu?", "MEB çocuk güvenliği protokolü", 3, 4],
    [2, "Kamera sistemi kritik noktaları görüyor ve kayıtlar KVKK'ya uygun saklanıyor mu?", "KVKK", 3, 3, ORG],
    [3, "Bahçe duvarı ve kapılar izinsiz girişi engelliyor mu?", "MEB çocuk güvenliği protokolü", 3, 4],
    [4, "Öğrenci teslim kuralı yazılı ve uygulanıyor mu?", "MEB çocuk güvenliği protokolü", 3, 5, ["okul"]],
    [5, "Kapı kilitleri, anahtar ve kart yönetimi kayıt altında mı?", "ISO 22301", 2, 3],
  ],
  yangin: [
    [1, "Yangın algılama ve alarm sistemi çalışıyor, bakımı güncel mi?", "Binaların Yangından Korunması Hakkında Yönetmelik", 3, 5],
    [2, "Söndürücüler yeterli sayıda, erişilebilir ve dolum tarihi geçerli mi?", "Binaların Yangından Korunması Hakkında Yönetmelik", 3, 4],
    [3, "Kaçış yolları işaretli ve acil aydınlatma çalışıyor mu?", "Binaların Yangından Korunması Hakkında Yönetmelik", 3, 5],
    [4, "Acil çıkış kapıları kilitsiz ve önleri açık mı?", "Binaların Yangından Korunması Hakkında Yönetmelik", 4, 5],
    [5, "Mutfak ve kazan dairesinde yangın önlemleri yeterli mi?", "Binaların Yangından Korunması Hakkında Yönetmelik", 3, 4],
    [6, "Yanıcı malzeme depolaması uygun mu?", "6331 sayılı İSG Kanunu", 3, 4],
  ],
  afet: [
    [1, "Dolap, raf ve ağır eşyalar duvara sabitlenmiş mi?", "İSMEP yapısal olmayan riskler rehberi", 4, 4],
    [2, "Afet ve acil durum çantaları hazır ve içerikleri güncel mi?", "AFAD afete hazırlık rehberi", 3, 3],
    [3, "Su, gıda ve battaniye stoğu kişi sayısına yetiyor mu?", "AFAD afete hazırlık rehberi", 3, 3, ORG],
    [4, "Afet sonrası iletişim ve yoklama yöntemi belirli mi (Nabız vb.)?", "ISO 22301", 3, 4],
    [5, "Doğal gaz ve elektrik ana kesme noktaları biliniyor ve işaretli mi?", "İSMEP yapısal olmayan riskler rehberi", 3, 4],
  ],
  acil: [
    [1, "Yazılı acil durum planı var ve son bir yıl içinde güncellendi mi?", "Acil Durumlar Yönetmeliği", 3, 4, ORG],
    [2, "Son 12 ayda tatbikat yapıldı ve raporlandı mı?", "Acil Durumlar Yönetmeliği", 3, 4],
    [3, "Destek elemanları (söndürme, kurtarma, ilk yardım, koruma) atanmış ve eğitimli mi?", "Acil Durumlar Yönetmeliği", 3, 4, ORG],
    [4, "Engelli ve özel gereksinimli kişiler için tahliye planı var mı?", "Acil Durumlar Yönetmeliği", 3, 5],
    [5, "Kat planları ve kaçış krokileri görünür yerlerde asılı mı?", "Acil Durumlar Yönetmeliği", 2, 3, ORG],
  ],
  teknik: [
    [1, "Elektrik panoları kilitli, etiketli ve kaçak akım rölesi var mı?", "Elektrik İç Tesisleri Yönetmeliği", 3, 5],
    [2, "Kablolar, uzatmalar ve prizler hasarsız ve aşırı yüklenmemiş mi?", "Elektrik İç Tesisleri Yönetmeliği", 3, 4],
    [3, "Doğal gaz tesisatı ve kombi/kazan bakımları güncel mi?", "Gaz dağıtım şirketi teknik şartnamesi", 2, 5],
    [4, "Asansör periyodik kontrolü geçerli mi?", "Asansör Periyodik Kontrol Yönetmeliği", 2, 5, BIG],
    [5, "Topraklama ve paratoner ölçümleri yapılmış mı?", "İş Ekipmanları Yönetmeliği", 2, 4, ORG],
  ],
  koruma: [
    [1, "Çalışanların ve servis personelinin adli sicil kontrolü yapılmış mı?", "MEB çocuk güvenliği protokolü", 2, 5],
    [2, "İstismar, akran zorbalığı ve şüpheli durum bildirim yolu yazılı mı?", "MEB çocuk güvenliği protokolü", 3, 5],
    [3, "Personel çocuk koruma eğitimi almış mı?", "MEB çocuk güvenliği protokolü", 3, 4],
    [4, "Tuvalet, soyunma odası gibi alanlarda gözetim kuralları var mı?", "MEB çocuk güvenliği protokolü", 3, 4],
  ],
  siber: [
    [1, "Kişisel veriler (öğrenci, çalışan, müşteri) için KVKK envanteri ve aydınlatma metni var mı?", "KVKK", 3, 4, ORG],
    [2, "Yönetici hesaplarında iki adımlı doğrulama açık mı?", "ISO 27001 ek A", 4, 4],
    [3, "Düzenli ve ayrı ortamda yedek alınıyor mu?", "ISO 22301", 3, 4],
    [4, "Misafir Wi-Fi ile iç ağ ayrılmış mı?", "ISO 27001 ek A", 3, 3],
    [5, "Çalışanlar oltalama (phishing) konusunda bilgilendirilmiş mi?", "ISO 27001 ek A", 4, 3, ORG],
  ],
  saglik: [
    [1, "İlk yardım sertifikalı personel sayısı yeterli mi?", "İlk Yardım Yönetmeliği", 3, 4, ORG],
    [2, "İlk yardım dolabı tam ve son kullanma tarihleri geçerli mi?", "İlk Yardım Yönetmeliği", 3, 3],
    [3, "Kronik hastalık ve alerji bilgileri ilgili personelce biliniyor mu?", "MEB okul sağlığı rehberi", 3, 4, BIG],
    [4, "Mutfak, yemekhane ve su depolarında hijyen kontrolü yapılıyor mu?", "Gıda Hijyeni Yönetmeliği", 2, 4, ORG],
  ],
  haberlesme: [
    [1, "Elektrik kesildiğinde de çalışan acil anons veya alarm sistemi var mı?", "Binaların Yangından Korunması Hakkında Yönetmelik", 3, 4, ORG],
    [2, "GSM ve internet kesilirse kullanılacak alternatif haberleşme yolu belirli mi (telsiz, kurye, buluşma noktası)?", "ISO 22301", 3, 4],
    [3, "Acil durum iletişim listesi güncel ve basılı bir kopyası erişilebilir yerde mi?", "Acil Durumlar Yönetmeliği", 3, 3],
    [4, "Acil durumda aileleri ve çalışan yakınlarını kimin, hangi kanaldan bilgilendireceği belirli mi?", "ISO 22301", 3, 4, ORG],
    [5, "Alternatif haberleşme yolları son 12 ayda gerçekten denendi mi?", "ISO 22301", 3, 3, ORG],
    [6, "Aile, afet sonrası buluşma yerini ve il dışındaki irtibat kişisini belirledi mi?", "AFAD aile afet planı", 3, 4, ["ev"]],
  ],
  sureklilik: [
    [1, "Kritik faaliyetler ve her birinin en fazla ne kadar süre durabileceği belirlenmiş mi?", "ISO 22301 (iş etki analizi)", 3, 4],
    [2, "Kilit görevlerdeki kişilerin yedeği var mı?", "ISO 22301", 3, 3],
    [3, "Bina kullanılamazsa faaliyetin sürdürüleceği alternatif yer ya da yöntem belirli mi?", "ISO 22301", 2, 4],
    [4, "Kritik tedarikçiler (yemek, servis, bilgi işlem) için yedek ya da sözleşmede afet maddesi var mı?", "ISO 22301", 3, 3],
    [5, "Kriz yönetim ekibi ve yetki devri sırası yazılı mı?", "ISO 22301", 3, 4],
    [6, "Kritik kayıtların bina dışından erişilebilir güncel bir kopyası var mı?", "ISO 22301", 3, 4],
  ],
};

export const CHECKLIST: ChecklistItem[] = AREAS.flatMap((area) =>
  ROWS[area.id].map(([n, question, basis, l, s, segments]) => ({
    id: `${area.id}.${String(n).padStart(2, "0")}`,
    area: area.id,
    question,
    basis,
    defaultLikelihood: l,
    defaultSeverity: s,
    segments: (segments ?? ALL).filter((x) => area.segments.includes(x)),
  })),
);

export const ITEM_BY_ID: Record<string, ChecklistItem> = Object.fromEntries(
  CHECKLIST.map((i) => [i.id, i]),
);

export const AREA_BY_ID = Object.fromEntries(AREAS.map((a) => [a.id, a])) as Record<AreaId, Area>;

/** Maddenin o kurum türündeki hâli: soru ve dayanak kurumun diliyle. */
/** Kurum türüne göre önerilen olasılık × şiddet. Evde hesap güvenliği önemlidir ama duman dedektörünün önüne geçmez. */
const SCALE: Partial<Record<SegmentId, Record<string, [Scale, Scale]>>> = {
  ev: { "siber.02": [3, 4] },
};

/** Okul dışında okul kelimesi geçmesin diye küçük metin düzeltmeleri. */
const TEXT_FIX: [RegExp, string][] = [
  [/\(öğrenci, çalışan, müşteri\)/, "(çalışan, müşteri)"],
];

export function itemFor(id: string, segment: SegmentId): ChecklistItem | undefined {
  const base = ITEM_BY_ID[id];
  if (!base) return undefined;
  const v = variant(id, segment);
  let basis =
    v?.basis ??
    (segment !== "okul" && /MEB/.test(base.basis) ? (base.basis.startsWith("MEB") ? "Tesis güvenliği iyi uygulamaları" : base.basis.replace(/ ve MEB [^,]*/, "")) : base.basis);
  if (segment === "ev" && /İSG|6331|İşyeri/.test(basis) && !v?.basis) basis = "Ev kazalarını önleme önerileri";
  let question = v?.question ?? base.question;
  if (segment !== "okul") for (const [re, to] of TEXT_FIX) question = question.replace(re, to);
  const sc = SCALE[segment]?.[id];
  return { ...base, question, basis, ...(sc ? { defaultLikelihood: sc[0], defaultSeverity: sc[1] } : {}) };
}

export function itemsFor(segment: SegmentId): ChecklistItem[] {
  return CHECKLIST.filter((i) => i.segments.includes(segment)).map((i) => itemFor(i.id, segment)!);
}

export function areasFor(segment: SegmentId): Area[] {
  return AREAS.filter((a) => a.segments.includes(segment)).map((a) => ({ ...a, name: areaNameFor(a.id, a.name, segment) }));
}

export function areaName(id: AreaId, segment: SegmentId): string {
  return areaNameFor(id, AREA_BY_ID[id].name, segment);
}

/** Alanın o kurum türündeki sıra numarası ("01"…): evde ve KOBİ'de olmayan alanlar atlanmaz, sıra kesintisiz akar. */
export function areaNo(id: AreaId, segment: SegmentId): string {
  const i = AREAS.filter((a) => a.segments.includes(segment)).findIndex((a) => a.id === id);
  return String((i < 0 ? AREA_BY_ID[id].no : i + 1)).padStart(2, "0");
}
