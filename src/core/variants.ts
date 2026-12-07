// Kurum türüne göre madde metinleri.
// Ana metinler okul ve genel kullanım içindir; şirket ve ev için aynı madde (aynı id, aynı puanlama)
// o kurumun diliyle sorulur. Burada yazılmayan alanlar ana metinden gelir.

import type { AreaId, SegmentId } from "./types";

export interface ItemVariant {
  question: string;
  basis?: string;
  look: string;
  ok: string;
  partial: string;
  bad: string;
  finding: string;
}

type V = [question: string, look: string, ok: string, partial: string, bad: string, finding: string, basis?: string];

const KURUM: Record<string, V> = {
  "cevre.01": [
    "Bina çevresinde araç, servis, forklift ve yaya trafiği ayrılmış mı?",
    "Vardiya giriş-çıkışında kapıya, otoparka ve yükleme alanına bak: servisler, kamyonlar, forkliftler ve yayalar aynı yerden mi geçiyor?",
    "Araç ve yaya yolları ayrı, yaya geçitleri ve yükleme alanı işaretli.",
    "Ayrım var ama yoğun saatte bozuluyor ya da işaret/bariyer eksik.",
    "Araçlar ve yayalar aynı alanı kullanıyor, çalışanlar araçların arasından geçiyor.",
    "Araç ve yaya trafiği birbirinden ayrılmamış",
    "6331 sayılı İSG Kanunu",
  ],
  "koruma.01": [
    "Taşeron, geçici ve dışarıdan hizmet veren personelin kimlik, eğitim ve yetki kontrolü yapılıyor mu?",
    "Temizlik, güvenlik, yemek gibi dışarıdan gelen personelin listesi, işe başlarken aldıkları eğitim ve hangi alanlara girebildikleri kayıtlı mı?",
    "Tüm dış personel kayıtlı, eğitimli ve yalnızca yetkili oldukları alanlara girebiliyor.",
    "Kayıt var ama eğitim ya da yetki sınırlaması eksik.",
    "Dışarıdan gelen personelin kim olduğu ve nereye girdiği takip edilmiyor.",
    "Dış personelin kimlik, eğitim ve yetki kontrolü yapılmıyor",
    "6331 sayılı İSG Kanunu",
  ],
  "koruma.02": [
    "Taciz, mobbing ve şiddet için güvenli ve gizli bir bildirim yolu yazılı mı?",
    "Bir çalışan taciz ya da mobbing yaşarsa kime, nasıl bildirir? Bildiren kişi korunuyor mu? İnsan kaynaklarına ve birkaç çalışana sor.",
    "Yazılı ve gizli bir bildirim yolu var, çalışanlar biliyor, bildirenler korunuyor.",
    "Yol var ama yazılı değil, gizli değil ya da çalışanlar bilmiyor.",
    "Belirli bir bildirim yolu yok.",
    "Taciz, mobbing ve şiddet için güvenli bildirim yolu yok",
    "4857 sayılı İş Kanunu",
  ],
  "koruma.03": [
    "Yöneticiler ve çalışanlar taciz, mobbing ve şiddeti önleme konusunda bilgilendirilmiş mi?",
    "Son iki yılda bu konuda eğitim ya da bilgilendirme yapıldı mı? Katılım kayıtlarına bak.",
    "Yöneticilerin ve çalışanların tamamı bilgilendirilmiş, kayıtlı.",
    "Yalnızca bir kısmı bilgilendirilmiş.",
    "Hiç bilgilendirme yapılmamış.",
    "Taciz ve mobbing önleme bilgilendirmesi yapılmamış",
    "4857 sayılı İş Kanunu",
  ],
  "koruma.04": [
    "Gece ya da yalnız çalışanlar için güvenlik önlemi (eşlik, kamera, acil çağrı) var mı?",
    "Gece vardiyası, nöbet ya da tek başına çalışılan yerler var mı? Bu kişiler sorun yaşarsa nasıl yardım çağırıyor, kim takip ediyor?",
    "Yalnız çalışanlar için düzenli kontrol, acil çağrı yolu ve güvenli ulaşım var.",
    "Bazı önlemler var ama eksik.",
    "Yalnız çalışanlar için hiçbir önlem yok.",
    "Yalnız ve gece çalışanlar için güvenlik önlemi yok",
    "6331 sayılı İSG Kanunu",
  ],
  "saglik.03": [
    "Çalışanın izin verdiği kronik hastalık ve alerji bilgileri ilk yardımcılarca biliniyor mu?",
    "Astım, şeker, epilepsi, ağır alerji gibi durumu olan ve bunu paylaşmayı kabul eden çalışanların listesi ilk yardımcılarda var mı? Acil ilaçlar nerede?",
    "İzinli bilgiler gizlilik içinde ilk yardımcılarda, acil ilaçların yeri biliniyor.",
    "Bilgi var ama düzensiz ya da ilk yardımcılar bilmiyor.",
    "Böyle bir bilgi tutulmuyor ve sorulmamış.",
    "Kronik hastalık ve alerji bilgisi ilk yardımcılarda yok",
    "İşyeri Sağlık ve Güvenlik Birimleri Yönetmeliği",
  ],
  "sureklilik.01": [
    "Kritik faaliyetler ve her birinin en fazla ne kadar süre durabileceği belirlenmiş mi?",
    "Yönetime sor: hangi işler durursa şirket ciddi zarar görür (ör. üretim, sevkiyat, maaş, müşteri hizmeti, bilgi sistemleri)? Her biri en fazla kaç gün durabilir? Yazılı mı?",
    "Kritik işler ve kabul edilebilir kesinti süreleri yazılı olarak belirlenmiş.",
    "Kritik işler biliniyor ama süreler belirlenmemiş ya da yazılı değil.",
    "Hiç düşünülmemiş.",
    "Kritik faaliyetler ve kabul edilebilir kesinti süreleri belirlenmemiş",
    "ISO 22301 (iş etki analizi)",
  ],
};

const EV: Record<string, V> = {
  "cevre.04": [
    "Aile, binaya en yakın toplanma alanını biliyor mu?",
    "e-Devlet’teki “Acil Toplanma Alanı Sorgulama” ya da AFAD Acil Mobil uygulamasından en yakın alana bak. Aile yerini biliyor mu, hiç gidildi mi?",
    "Herkes yeri biliyor ve en az bir kez birlikte gidilmiş.",
    "Bir kişi biliyor, diğerleri bilmiyor.",
    "Kimse bilmiyor.",
    "Aile en yakın toplanma alanını bilmiyor",
    "AFAD aile afet planı",
  ],
  "bina.01": [
    "Binanın deprem dayanımı incelenmiş mi (ör. riskli yapı tespiti)?",
    "Bina yönetiminden ya da belediyeden binanın riskli yapı tespiti yapılıp yapılmadığını öğren. Yapım yılına bak; 2000 öncesi binalar önceliklidir.",
    "Bina incelenmiş; sağlam bulunmuş ya da güçlendirilmiş.",
    "İnceleme süreci başlatılmış ama sonuçlanmamış.",
    "Hiç incelenmemiş ve kimse bilmiyor.",
    "Binanın deprem dayanımı incelenmemiş",
    "6306 sayılı Kanun ve TBDY 2018",
  ],
  "erisim.01": [
    "Dış kapı güvenli kilitleniyor ve kim olduğu görülmeden kapı açılmıyor mu?",
    "Dış kapının kilidine, kapı dürbünü ya da diyafon olup olmadığına bak. Çocuklar tanımadıkları birine kapıyı açmamayı biliyor mu?",
    "Kapı sağlam kilitleniyor, kim geldiği görülüyor, aile kuralı biliyor.",
    "Kilit iyi ama kim geldiği görülmüyor ya da kural herkesçe bilinmiyor.",
    "Kapı zayıf kilitleniyor ve kim gelse açılıyor.",
    "Kapı güvenliği ve kapıyı açma kuralı yetersiz",
    "Emniyet Genel Müdürlüğü suç önleme önerileri",
  ],
  "erisim.03": [
    "Balkon, bahçe ve alt kat pencerelerinden kolay giriş engellenmiş mi?",
    "Giriş katı ya da bahçe katıysa pencerelere ve balkon kapısına bak: kilit, parmaklık ya da güvenlik kilidi var mı?",
    "Dışarıdan kolay girilebilecek nokta yok.",
    "Bir iki zayıf nokta var.",
    "Pencere ya da balkon kapısı dışarıdan kolayca açılabiliyor.",
    "Pencere ve balkondan kolay giriş mümkün",
    "Emniyet Genel Müdürlüğü suç önleme önerileri",
  ],
  "erisim.05": [
    "Yedek anahtarlar güvenilir kişide ya da güvenli yerde mi?",
    "Yedek anahtar kimde? Paspas altında, saksıda gibi bilinen bir yerde mi duruyor?",
    "Yedek anahtar güvenilir bir yakında ya da güvenli bir yerde.",
    "Kimde olduğu tam bilinmiyor.",
    "Anahtar kapının yakınında herkesin bulabileceği bir yerde.",
    "Yedek anahtarlar güvensiz yerde",
    "Emniyet Genel Müdürlüğü suç önleme önerileri",
  ],
  "yangin.01": [
    "Evde duman dedektörü var ve çalışıyor mu?",
    "Tavanda duman dedektörü var mı? Test düğmesine bas; ses çıkarıyor mu? Pili ne zaman değişti?",
    "Mutfak dışında, yatak odalarına yakın en az bir dedektör var ve çalışıyor.",
    "Dedektör var ama pili bitmiş ya da hiç test edilmemiş.",
    "Evde duman dedektörü yok.",
    "Evde çalışan duman dedektörü yok",
    "İtfaiye yangın güvenliği önerileri",
  ],
  "yangin.02": [
    "Evde en az bir yangın söndürücü var ve tarihi geçerli mi?",
    "Söndürücünün üzerindeki dolum tarihine ve ibrenin yeşilde olup olmadığına bak. Herkesin bilebileceği bir yerde mi?",
    "Söndürücü var, tarihi geçerli, mutfağa yakın ve herkes yerini biliyor.",
    "Var ama tarihi geçmiş ya da kimse nasıl kullanılacağını bilmiyor.",
    "Evde söndürücü yok.",
    "Evde kullanılabilir yangın söndürücü yok",
    "İtfaiye yangın güvenliği önerileri",
  ],
  "yangin.03": [
    "Gece karanlıkta evden çıkış yolu açık ve yatak başında el feneri var mı?",
    "Yatak odasından dış kapıya kadar yolu karanlıkta düşün: önünde eşya var mı? Her yatağın yanında el feneri ya da şarjlı lamba var mı?",
    "Yol açık, herkesin yanında el feneri var.",
    "Yol açık ama el feneri yok ya da bazı odalarda yok.",
    "Çıkış yolunda devrilebilecek eşyalar var ve el feneri yok.",
    "Gece çıkış yolu kapalı ya da el feneri yok",
    "AFAD aile afet planı",
  ],
  "yangin.04": [
    "Dış kapı ve balkon kapısı acil durumda hızla açılabiliyor mu?",
    "Dış kapı anahtarla mı açılıyor? Anahtar kapının yanında, herkesin bildiği yerde mi? Önünde ayakkabılık ya da eşya var mı?",
    "Kapılar hızla açılıyor, anahtar yerinde, önleri boş.",
    "Açılıyor ama anahtar aranıyor ya da önü kısmen kapalı.",
    "Kapı kilitli kalıyor ve anahtarın yeri belli değil.",
    "Acil durumda kapıdan hızlı çıkılamıyor",
    "İtfaiye yangın güvenliği önerileri",
  ],
  "yangin.05": [
    "Mutfakta yangın önlemleri (yangın battaniyesi, temiz davlumbaz) var mı?",
    "Davlumbaz filtresi yağlı mı? Ocak yanında kolay tutuşan şey var mı? Yangın battaniyesi var mı?",
    "Davlumbaz temiz, ocak çevresi düzenli, yangın battaniyesi var.",
    "Bazı eksikler var.",
    "Hiçbir önlem yok, ocak çevresinde tutuşabilecek şeyler var.",
    "Mutfakta yangın önlemleri yok",
    "İtfaiye yangın güvenliği önerileri",
  ],
  "yangin.06": [
    "Tiner, tüp, boya gibi yanıcı malzemeler güvenli saklanıyor mu?",
    "Balkon, depo ve dolaplara bak: tüp, tiner, boya, gaz kartuşu nerede ve nasıl duruyor?",
    "Yanıcı malzeme az ve güvenli, havadar bir yerde.",
    "Bir iki şey uygun olmayan yerde.",
    "Yanıcı malzemeler ısı kaynağının ya da çıkışın yanında.",
    "Yanıcı malzemeler güvensiz saklanıyor",
    "İtfaiye yangın güvenliği önerileri",
  ],
  "afet.04": [
    "Deprem sonrası aile birbirinin durumunu nasıl öğreneceğini biliyor mu?",
    "Aileye sor: deprem ayrı yerlerdeyken olursa birbirinize nasıl haber vereceksiniz? Kısa mesaj, aile grubu ya da il dışındaki bir yakın üzerinden mi?",
    "Yöntem belirli ve ailedeki herkes biliyor.",
    "Konuşulmuş ama herkes bilmiyor.",
    "Hiç konuşulmamış.",
    "Ailenin deprem sonrası haberleşme yöntemi belirli değil",
    "AFAD aile afet planı",
  ],
  "afet.05": [
    "Doğal gaz, su vanası ve elektrik sigortasının yerini evdeki yetişkinler biliyor mu?",
    "Evdeki her yetişkine sor: gaz vanası, su vanası ve sigorta kutusu nerede, nasıl kapatılır? Gösterebiliyorlar mı?",
    "Tüm yetişkinler yerini biliyor ve kapatabiliyor.",
    "Yalnızca bir kişi biliyor.",
    "Kimse bilmiyor.",
    "Gaz, su ve elektrik kesme noktaları bilinmiyor",
    "AFAD aile afet planı",
  ],
  "acil.02": [
    "Aile son 12 ayda “çök-kapan-tutun” ve evden çıkış tatbikatı yaptı mı?",
    "Aileye sor: deprem anında evde nerede çökeceğinizi, sonra nasıl çıkacağınızı hiç birlikte denediniz mi?",
    "Son bir yılda birlikte denenmiş.",
    "Konuşulmuş ama denenmemiş.",
    "Hiç konuşulmamış.",
    "Aile deprem tatbikatı yapmamış",
    "AFAD aile afet planı",
  ],
  "acil.04": [
    "Yaşlı, engelli ya da küçük çocuğa deprem ve yangın anında kimin yardım edeceği belli mi?",
    "Evde yardıma ihtiyacı olan biri varsa kim ona yardım edecek? Gerekirse komşuyla anlaşma yapıldı mı?",
    "Kimin yardım edeceği belli, yedeği de var.",
    "Belli ama yedeği yok.",
    "Hiç düşünülmemiş.",
    "Yardıma ihtiyacı olan aile üyesi için plan yok",
    "AFAD aile afet planı",
  ],
  "teknik.01": [
    "Sigorta kutusunda kaçak akım rölesi var ve yetişkinler yerini biliyor mu?",
    "Sigorta kutusunu aç: test düğmeli bir sigorta (kaçak akım rölesi) var mı? Düğmeye basınca elektrik kesiliyor mu?",
    "Kaçak akım rölesi var, test edilince çalışıyor.",
    "Var ama hiç test edilmemiş.",
    "Kaçak akım rölesi yok.",
    "Evde kaçak akım rölesi yok",
    "Elektrik İç Tesisleri Yönetmeliği",
  ],
  "teknik.03": [
    "Kombi bakımı yapılmış ve gaz kaçağı alarmı ya da depremde gazı kesen vana var mı?",
    "Kombinin son bakım tarihine bak. Gaz alarmı ya da deprem anında gazı kesen vana takılı mı?",
    "Bakım son bir yıl içinde yapılmış, gaz alarmı ya da otomatik kesme vanası var.",
    "Bakım yapılmış ama alarm ya da vana yok.",
    "Bakım yapılmamış ve hiçbir önlem yok.",
    "Kombi bakımı ve gaz güvenliği eksik",
    "Gaz dağıtım şirketi önerileri",
  ],
  "siber.02": [
    "E-posta ve banka hesaplarında iki adımlı doğrulama açık mı?",
    "E-posta ve banka uygulamalarında girişte telefona kod ya da onay geliyor mu?",
    "Ailedeki yetişkinlerin hepsinde açık.",
    "Bazılarında açık.",
    "Hiçbirinde açık değil.",
    "Hesaplarda iki adımlı doğrulama kapalı",
    "BTK güvenli internet önerileri",
  ],
  "siber.03": [
    "Fotoğraflar ve önemli belgelerin (tapu, kimlik, sigorta) bir kopyası evin dışında var mı?",
    "Önemli belgelerin fotoğrafı ya da taraması bulutta veya güvendiğin bir yakında var mı? Ev hasar görürse ulaşabilir misin?",
    "Önemli belgelerin güncel kopyası evin dışında ve erişilebilir.",
    "Bir kısmının kopyası var.",
    "Hiç kopya yok.",
    "Önemli belgelerin ev dışında kopyası yok",
    "AFAD aile afet planı",
  ],
  "siber.04": [
    "Ev Wi-Fi şifresi güçlü ve modemin fabrika şifresi değiştirilmiş mi?",
    "Modemin altındaki yazılı şifre hâlâ kullanılıyor mu? Wi-Fi şifresi tahmin edilebilir mi?",
    "Şifreler değiştirilmiş ve güçlü.",
    "Wi-Fi şifresi iyi ama modem yönetim şifresi fabrika ayarında.",
    "Her şey fabrika ayarında.",
    "Ev ağı fabrika şifreleriyle kullanılıyor",
    "BTK güvenli internet önerileri",
  ],
  "saglik.02": [
    "Evde ilk yardım çantası tam ve ilaçların tarihi geçerli mi?",
    "İlk yardım çantasını aç: sargı bezi, yara bandı, ateş düşürücü var mı? Tarihleri geçmiş mi? Düzenli kullanılan ilaçlardan birkaç günlük yedek var mı?",
    "Çanta tam, tarihler geçerli, düzenli ilaçların yedeği var.",
    "Çanta var ama eksik ya da bazı tarihler geçmiş.",
    "İlk yardım çantası yok.",
    "Evde ilk yardım çantası yok ya da eksik",
    "AFAD aile afet planı",
  ],
  "haberlesme.02": [
    "Elektrik ve internet giderse haber almak için pilli radyo ya da dolu powerbank var mı?",
    "Evde pilli ya da kurmalı radyo var mı? Powerbank dolu mu, yerini herkes biliyor mu?",
    "Radyo ve dolu powerbank var, yerleri biliniyor.",
    "Biri var, diğeri yok ya da boş.",
    "İkisi de yok.",
    "Elektrik kesintisinde haber alma ve şarj imkânı yok",
    "AFAD aile afet planı",
  ],
  "haberlesme.03": [
    "Önemli telefon numaraları kâğıda yazılı ve afet çantasında mı?",
    "Telefon kapanırsa ezbere bildiğiniz numara var mı? Aile, yakınlar ve doktor numaraları kâğıda yazılı mı?",
    "Numaralar yazılı ve afet çantasında.",
    "Yazılı ama çantada değil ya da eksik.",
    "Hiçbir yerde yazılı değil.",
    "Önemli numaralar kâğıda yazılı değil",
    "AFAD aile afet planı",
  ],
};

const OVERRIDES: Partial<Record<SegmentId, Record<string, V>>> = { kurum: KURUM, ev: EV };

export function variant(itemId: string, segment: SegmentId): ItemVariant | undefined {
  const v = OVERRIDES[segment]?.[itemId];
  if (!v) return undefined;
  const [question, look, ok, partial, bad, finding, basis] = v;
  return { question, look, ok, partial, bad, finding, ...(basis ? { basis } : {}) };
}

export const VARIANT_IDS: Partial<Record<SegmentId, string[]>> = Object.fromEntries(
  Object.entries(OVERRIDES).map(([seg, rec]) => [seg, Object.keys(rec ?? {})]),
);

/** Alan adları da kurum türüne uyar. */
const AREA_NAMES: Partial<Record<SegmentId, Partial<Record<AreaId, string>>>> = {
  kurum: { koruma: "Çalışan koruma ve taciz önleme" },
  ev: { erisim: "Kapı ve giriş güvenliği", acil: "Aile afet planı ve tatbikat", siber: "Dijital güvenlik ve belgeler" },
};

export function areaNameFor(area: AreaId, defaultName: string, segment: SegmentId): string {
  return AREA_NAMES[segment]?.[area] ?? defaultName;
}
