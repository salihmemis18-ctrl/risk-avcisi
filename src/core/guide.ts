// Saha rehberi: her madde için "neye bakacaksın" ve üç cevabın bu maddede ne anlama geldiği.
// Değerlendirici uzman olmak zorunda değil; bu metinler kararı kolaylaştırır, kararı yine o verir.

export interface ItemGuide {
  /** Nasıl bakılır: sahada somut olarak ne kontrol edilir. */
  look: string;
  ok: string;
  partial: string;
  bad: string;
}

type G = [look: string, ok: string, partial: string, bad: string];

const RAW: Record<string, G> = {
  // 01 Çevre ve konum
  "cevre.01": [
    "Sabah giriş ya da akşam çıkış saatinde kapıya bak: servisler, veli araçları ve yayalar aynı yerden mi geçiyor?",
    "Araç ve yaya girişi ayrı; servis indirme-bindirme yeri belirli ve korunaklı.",
    "Ayrım var ama yoğun saatte bozuluyor, ya da işaret/bariyer eksik.",
    "Araçlar ve yayalar aynı alanı kullanıyor, çocuklar araçların arasından geçiyor.",
  ],
  "cevre.02": [
    "Binanın çevresine (yaklaşık 100 m) bak: akaryakıt istasyonu, tüp/kimyasal depo, trafo, yüksek gerilim hattı var mı?",
    "Yakında böyle bir tesis yok ya da arada güvenli mesafe ve engel var.",
    "Tesis yakında ama riskin farkındalar, acil durum planında yer alıyor.",
    "Tehlikeli tesis bitişikte ya da çok yakında ve planda hiç düşünülmemiş.",
  ],
  "cevre.03": [
    "Bina dere kenarında, çukurda ya da eğimli bir yamaçta mı? Daha önce su baskını oldu mu? Panelde konum tehlikesi girildiyse oraya da bak.",
    "Bina taşkın ve heyelan riski olan bir yerde değil.",
    "Risk var ama önlem alınmış (ör. bodrumda değerli eşya yok, su tahliye pompası var).",
    "Bina dere yatağında ya da heyelan alanında ve önlem yok; geçmişte su basmış.",
  ],
  "cevre.04": [
    "Tahliyede herkesin toplanacağı yere git: yeri belli mi, tabelası var mı, herkese yetecek kadar büyük mü, bina ve direklerden uzak mı?",
    "Toplanma alanı belirli, tabelalı, yeterince büyük ve binaya, duvara, direğe uzak.",
    "Alan var ama tabelası yok, küçük ya da çalışanların bir kısmı bilmiyor.",
    "Toplanma alanı belirlenmemiş ya da bina yıkılırsa üzerine düşecek kadar yakın.",
  ],
  "cevre.05": [
    "Akşam bahçeyi, otoparkı ve bina arkasını dolaş: karanlık köşe, görülmeyen giriş var mı?",
    "Çevre iyi aydınlatılmış, gözden kaçan köşe yok.",
    "Birkaç karanlık nokta ya da arızalı lamba var.",
    "Bahçe ve girişlerin önemli kısmı karanlık, gizlenmeye uygun kör noktalar var.",
  ],

  // 02 Bina ve yapı
  "bina.01": [
    "Yönetimden binanın deprem performans raporunu ya da güçlendirme belgesini iste. Binanın yapım yılını not et.",
    "Yetkili bir kuruluşun hazırladığı güncel performans raporu var; gerekiyorsa güçlendirme yapılmış.",
    "Rapor eski, eksik ya da güçlendirme önerilmiş ama henüz yapılmamış.",
    "Hiçbir değerlendirme yapılmamış ya da kimse bilmiyor.",
  ],
  "bina.02": [
    "Bodrum, otopark ve merdiven boşluğundaki kolon ve kirişlere bak: çatlak, dökülen sıva, paslı demir, su sızıntısı var mı? Sen karar verme, yalnızca gördüğünü kaydet.",
    "Gözle görülür hasar yok.",
    "Kılcal çatlak ya da rutubet var; bir mühendisin bakması iyi olur.",
    "Belirgin çatlak, açığa çıkmış paslı demir ya da sürekli su alan taşıyıcı eleman var. Uzman incelemesi gerekir.",
  ],
  "bina.03": [
    "Merdiven korkuluklarını salla, pencerelerin açılma kilidine ve camlara bak. Biri tırmanabilir ya da düşebilir mi, cam kırılırsa kesebilir mi?",
    "Korkuluklar sağlam ve yeterince yüksek, pencerelerde emniyet kilidi var, camlar güvenli.",
    "Birkaç yerde gevşek korkuluk ya da kilitsiz pencere var.",
    "Korkuluklar alçak ya da sallanıyor, üst katlarda pencereler tamamen açılabiliyor.",
  ],
  "bina.04": [
    "Tavana ve dış cepheye bak: sarkan asma tavan, gevşek panel, düşmeye hazır sıva ya da kaplama var mı?",
    "Asma tavan ve cephe sağlam ve sabitlenmiş.",
    "Birkaç gevşek panel ya da çatlak kaplama var.",
    "Sarkan tavan, kopmuş kaplama ya da insanların üstüne düşebilecek parçalar var.",
  ],

  // 03 Giriş ve erişim
  "erisim.01": [
    "Ziyaretçi gibi kapıdan gir: biri seni durdurup kimlik ve gelme nedeni soruyor mu? Kayıt defteri ya da sistemi var mı?",
    "Tüm girişler kontrollü, her ziyaretçi kayda geçiyor ve kart takıyor.",
    "Ana kapı kontrollü ama yan girişler açık ya da kayıt düzensiz.",
    "İsteyen girip çıkabiliyor, kimse sormuyor.",
  ],
  "erisim.02": [
    "Kamera ekranına bak: girişler, bahçe ve koridorlar görünüyor mu? Kayıtlar kaç gün saklanıyor, kimler izleyebiliyor?",
    "Kritik noktalar görünüyor, kayıt süresi belirli, erişim yetkili kişilerle sınırlı.",
    "Bazı kritik noktalar görünmüyor ya da kayıtlara herkes erişebiliyor.",
    "Kamera yok, çalışmıyor ya da kayıt tutulmuyor.",
  ],
  "erisim.03": [
    "Bahçe duvarını ve kapıları dolaş: dışarıdan kolayca girilebilecek boşluk, alçak duvar ya da açık bırakılmış kapı var mı?",
    "Duvar ve kapılar izinsiz girişe izin vermiyor, kapılar kontrollü.",
    "Bir iki zayıf nokta var (alçak duvar, kilitlenmeyen kapı).",
    "Bahçe her yerden kolayca giriliyor.",
  ],
  "erisim.04": [
    "Okul çıkışında çocukların kime teslim edildiğine bak. Veli dışında biri alacaksa ne yapılıyor? Yazılı kural var mı?",
    "Yazılı kural var ve uygulanıyor; tanınmayan kişiye çocuk verilmiyor.",
    "Kural var ama her zaman uygulanmıyor.",
    "Yazılı kural yok; çocuklar kimin aldığına bakılmadan çıkıyor.",
  ],
  "erisim.05": [
    "Anahtarlar ve giriş kartları kimde, listesi var mı? İşten ayrılanın kartı iptal ediliyor mu?",
    "Kimde hangi anahtar ve kart olduğu kayıtlı, ayrılanlarınki hemen iptal ediliyor.",
    "Liste var ama güncel değil.",
    "Kimde ne olduğu bilinmiyor.",
  ],

  // 04 Yangın
  "yangin.01": [
    "Alarm panelinde arıza ışığı var mı? Son bakım etiketine ve bakım raporuna bak. Dedektörler her katta var mı?",
    "Sistem çalışıyor, son bir yıl içinde bakımı yapılmış ve raporlanmış.",
    "Sistem çalışıyor ama bakımı gecikmiş ya da bazı alanlarda dedektör yok.",
    "Alarm sistemi yok, arızalı ya da kapatılmış.",
  ],
  "yangin.02": [
    "Söndürücülerin üzerindeki dolum tarihine, ibrenin yeşilde olup olmadığına ve önlerinin açık olduğuna bak.",
    "Her katta yeterli söndürücü var, dolumları geçerli, kolayca ulaşılıyor.",
    "Bazılarının dolum tarihi geçmiş ya da önleri kapalı.",
    "Söndürücü yok denecek kadar az ya da çoğunun tarihi geçmiş.",
  ],
  "yangin.03": [
    "Koridorlarda 'ACİL ÇIKIŞ' yönlendirmelerini takip et. Işıkları kapatınca acil aydınlatma yanıyor mu?",
    "Kaçış yolları baştan sona işaretli, acil aydınlatma çalışıyor.",
    "İşaretler bazı yerlerde eksik ya da birkaç acil lamba yanmıyor.",
    "İşaret yok ya da acil aydınlatma hiç çalışmıyor.",
  ],
  "yangin.04": [
    "Her acil çıkış kapısını içeriden açmayı dene. Kilit, zincir, önüne konmuş eşya var mı?",
    "Tüm acil çıkışlar içeriden kolayca açılıyor ve önleri boş.",
    "Bir kapının önü kısmen kapalı ama açılabiliyor.",
    "En az bir acil çıkış kilitli, zincirli ya da önü tamamen kapalı. Bu en ağır bulgulardandır.",
  ],
  "yangin.05": [
    "Mutfakta davlumbaz ve baca temizliğine, yangın battaniyesine, kazan dairesinde düzene ve kapıya bak.",
    "Davlumbaz temiz, yangın battaniyesi ve uygun söndürücü var; kazan dairesi düzenli ve kapısı kapalı.",
    "Bazı eksikler var (yağlı davlumbaz, battaniye yok).",
    "Kazan dairesi depo gibi kullanılıyor ya da mutfakta hiçbir önlem yok.",
  ],
  "yangin.06": [
    "Depo, bodrum ve merdiven altlarına bak: boya, tiner, kâğıt, karton yığını nerede ve nasıl duruyor?",
    "Yanıcı malzeme az, düzenli ve kapalı, havalandırılan bir yerde.",
    "Bazı yerlerde gereksiz yanıcı malzeme birikmiş.",
    "Kaçış yollarında ya da elektrik panosu yanında yanıcı malzeme yığılı.",
  ],

  // 05 Deprem ve afet
  "afet.01": [
    "Odalarda, ofislerde ve koridorlarda dolap, kitaplık, raf ve ekranları hafifçe çek: duvara bağlı mı, devrilir mi?",
    "Devrilebilecek tüm eşyalar duvara sabit.",
    "Bir kısmı sabit, bir kısmı değil.",
    "Neredeyse hiçbir şey sabit değil; deprem anında devrilecek dolaplar var.",
  ],
  "afet.02": [
    "Afet çantalarını aç: su, el feneri, düdük, ilk yardım malzemesi var mı? Son kullanma tarihleri geçmiş mi?",
    "Çantalar hazır, içerikleri tam ve tarihleri geçerli; nerede durduğu biliniyor.",
    "Çanta var ama eksik ya da bazı ürünlerin tarihi geçmiş.",
    "Afet çantası yok.",
  ],
  "afet.03": [
    "Depoda su, kuru gıda ve battaniye var mı? Kişi sayısına göre en az bir gün yetiyor mu?",
    "Kişi sayısına yetecek stok var ve tarihleri takip ediliyor.",
    "Stok var ama yetersiz ya da tarihleri takip edilmiyor.",
    "Hiç stok yok.",
  ],
  "afet.04": [
    "Deprem anında kimin güvende olduğunu nasıl öğreneceklerini sor. Liste, sorumlu ya da Nabız gibi bir yöntem var mı?",
    "Yoklama yöntemi belirli, sorumlular biliyor ve denenmiş.",
    "Yöntem var ama hiç denenmemiş ya da herkes bilmiyor.",
    "Kimin nerede olduğunu öğrenmenin bir yolu yok.",
  ],
  "afet.05": [
    "Doğal gaz ana vanası ve elektrik ana şalteri nerede? Üzerinde etiket var mı? Görevli kişi yerini biliyor mu?",
    "Vanalar ve şalter işaretli, görevliler yerini biliyor ve nasıl kapatılacağını gösterebiliyor.",
    "Yeri biliniyor ama işaret yok ya da ulaşmak zor.",
    "Kimse yerini bilmiyor.",
  ],

  // 06 Acil durum planı ve tatbikat
  "acil.01": [
    "Yazılı acil durum planını iste. Tarihine ve içindeki isimlerin hâlâ kurumda olup olmadığına bak.",
    "Plan var, son bir yıl içinde güncellenmiş, isimler doğru.",
    "Plan var ama eski ya da içindeki kişilerin bir kısmı ayrılmış.",
    "Yazılı plan yok.",
  ],
  "acil.02": [
    "Son tatbikatın tarihini ve raporunu iste. Raporda eksikler yazılmış mı, giderilmiş mi?",
    "Son 12 ayda tatbikat yapılmış, raporlanmış ve eksikler üzerine çalışılmış.",
    "Tatbikat yapılmış ama raporu yok ya da eksikler takip edilmemiş.",
    "Son 12 ayda tatbikat yapılmamış.",
  ],
  "acil.03": [
    "Söndürme, kurtarma, ilk yardım ve koruma ekiplerinin listesini iste. Bu kişilere görevlerini sor.",
    "Ekipler atanmış, eğitim almış ve görevlerini biliyor.",
    "Ekipler kâğıt üzerinde var ama eğitim eksik ya da kişiler görevini bilmiyor.",
    "Ekip atanmamış.",
  ],
  "acil.04": [
    "Tekerlekli sandalye kullanan, görme ya da işitme engelli, küçük yaşta kişiler tahliyede nasıl çıkarılacak? Sorumlu kişi belirli mi?",
    "Her özel gereksinimli kişi için yazılı yöntem ve sorumlu var.",
    "Genel bir fikir var ama yazılı değil ya da sorumlu belirli değil.",
    "Hiç düşünülmemiş.",
  ],
  "acil.05": [
    "Koridorlarda ve odalarda 'buradasınız' işaretli kaçış krokisi asılı mı? Kroki binanın şimdiki hâline uyuyor mu?",
    "Krokiler her katta görünür yerde ve güncel.",
    "Bazı katlarda yok ya da kroki eski.",
    "Hiç kroki yok.",
  ],

  // 07 Elektrik, gaz ve teknik tesisat
  "teknik.01": [
    "Elektrik panolarının kapağı kilitli mi, sigortaların neyi açtığı yazılı mı? Panoda kaçak akım rölesi var mı (genelde test düğmeli bir sigorta)?",
    "Panolar kilitli, etiketli, kaçak akım rölesi var ve önleri boş.",
    "Pano var ama etiketsiz ya da kapağı açık.",
    "Pano açık, kablolar ortada ya da kaçak akım rölesi yok.",
  ],
  "teknik.02": [
    "Prizlere, uzatma kablolarına ve görünen kablolara bak: kararmış priz, eriyik, uç uca eklenmiş uzatma, yerde ezilen kablo var mı?",
    "Kablolar ve prizler sağlam, uzatma kullanımı az ve düzenli.",
    "Birkaç hasarlı priz ya da gelişigüzel uzatma var.",
    "Kararmış, eriyik prizler ya da birbirine eklenmiş, aşırı yüklenmiş uzatmalar var.",
  ],
  "teknik.03": [
    "Kombi ya da kazanın son bakım tarihine ve gaz tesisatının periyodik kontrol belgesine bak. Gaz kokusu var mı?",
    "Bakımlar son bir yıl içinde yapılmış ve belgeli, gaz kokusu yok.",
    "Bakım gecikmiş ama sorun görünmüyor.",
    "Hiç bakım yapılmamış ya da gaz kokusu var.",
  ],
  "teknik.04": [
    "Asansörün içindeki etikete bak: yeşil (uygun) mu, sarı ya da kırmızı mı? Kontrol tarihi bir yıldan eski mi?",
    "Yeşil etiket var ve tarih geçerli.",
    "Sarı etiket var (hafif kusur) ya da kontrol tarihi yaklaşmış.",
    "Kırmızı etiket var, etiket yok ya da tarih geçmiş.",
  ],
  "teknik.05": [
    "Topraklama ve paratoner ölçüm raporlarını iste. Tarihlerine bak.",
    "Ölçümler son bir yıl içinde yapılmış ve uygun çıkmış.",
    "Ölçüm yapılmış ama eski ya da bazı eksikler raporda yazıyor.",
    "Ölçüm hiç yapılmamış.",
  ],

  // 08 Çocuk ve kişi koruma
  "koruma.01": [
    "Personel dosyalarında adli sicil kaydı var mı diye yönetime sor. Servis şoförleri ve hostesler de dahil.",
    "Tüm çalışanlar ve servis personeli için adli sicil kaydı alınmış.",
    "Kadrolu personel için var, servis ya da dışarıdan gelen personel için yok.",
    "Hiç kontrol edilmiyor.",
  ],
  "koruma.02": [
    "Bir öğrenci istismar ya da zorbalık bildirirse ne olur? Kime söylenir, yazılı bir yol var mı? Personele sor.",
    "Yazılı bildirim yolu var, personel ve öğrenciler biliyor.",
    "Yol var ama yazılı değil ya da herkes bilmiyor.",
    "Belirli bir bildirim yolu yok.",
  ],
  "koruma.03": [
    "Öğretmen ve personele çocuk koruma ya da istismar farkındalığı eğitimi alıp almadıklarını sor; kayıtlara bak.",
    "Personelin tamamı eğitim almış ve kayıtlı.",
    "Bir kısmı almış.",
    "Kimse eğitim almamış.",
  ],
  "koruma.04": [
    "Tuvalet, soyunma odası, revir gibi yerlerde yetişkin-çocuk yalnız kalma kuralları var mı? Kapılar, gözetim düzeni nasıl?",
    "Yazılı kurallar var ve uygulanıyor.",
    "Kurallar sözlü ya da her zaman uygulanmıyor.",
    "Hiçbir kural yok.",
  ],

  // 09 Siber güvenlik ve veri
  "siber.01": [
    "Kurumun kişisel veri envanteri (hangi veriyi neden tuttuğu listesi) ve aydınlatma metni var mı? Web sitesinde ya da kayıt formunda bak.",
    "Envanter ve aydınlatma metni hazır ve güncel.",
    "Aydınlatma metni var ama envanter eksik.",
    "İkisi de yok.",
  ],
  "siber.02": [
    "E-posta, kurumun kullandığı yazılımlar ve sosyal medya yönetici hesaplarında girişte telefona kod geliyor mu?",
    "Tüm yönetici hesaplarında iki adımlı doğrulama açık.",
    "Bazılarında açık.",
    "Hiçbirinde açık değil.",
  ],
  "siber.03": [
    "Önemli dosyaların yedeği nerede? Binadan ayrı bir yerde (bulut ya da başka bina) mı? Son yedek ne zaman alınmış?",
    "Düzenli yedek alınıyor, bir kopya bina dışında ve geri yükleme denenmiş.",
    "Yedek var ama aynı binada ya da düzensiz.",
    "Yedek alınmıyor.",
  ],
  "siber.04": [
    "Misafir Wi-Fi ağı ile personelin ve kameraların bağlı olduğu iç ağ ayrı mı? Wi-Fi şifresi her yere asılı mı?",
    "Misafir ağı ayrı, iç ağ şifresi yalnızca yetkililerde.",
    "Ayrı ağ var ama şifreler çok kişide.",
    "Herkes aynı ağa bağlanıyor.",
  ],
  "siber.05": [
    "Personele sahte e-posta (oltalama) konusunda bilgilendirme yapıldı mı? Şüpheli bir e-postayı kime bildireceklerini biliyorlar mı?",
    "Düzenli bilgilendirme yapılıyor, bildirim yolu biliniyor.",
    "Bir kez anlatılmış.",
    "Hiç konuşulmamış.",
  ],

  // 10 Sağlık, ilk yardım ve hijyen
  "saglik.01": [
    "İlk yardım sertifikası olan personelin listesini iste. Sertifikaların süresi geçmiş mi? Her katta ya da vardiyada biri var mı?",
    "Yeterli sayıda sertifikalı personel var ve her vardiyada en az biri bulunuyor.",
    "Sertifikalı personel var ama az ya da bazılarının süresi dolmuş.",
    "Sertifikalı kimse yok.",
  ],
  "saglik.02": [
    "İlk yardım dolabını aç: malzemeler tam mı, son kullanma tarihleri geçmiş mi?",
    "Dolap tam, tarihler geçerli, kontrol eden kişi belli.",
    "Birkaç eksik ya da tarihi geçmiş ürün var.",
    "Dolap yok ya da büyük ölçüde boş.",
  ],
  "saglik.03": [
    "Alerjisi, astımı, epilepsisi gibi durumu olan öğrencilerin listesi ilgili öğretmen ve personelde var mı? Acil ilaçları nerede?",
    "Liste güncel, ilgili personel biliyor, acil ilaçlar erişilebilir.",
    "Liste var ama herkes bilmiyor.",
    "Böyle bir bilgi tutulmuyor.",
  ],
  "saglik.04": [
    "Mutfak ve yemekhanede temizlik çizelgesine, su deposunun temizlik tarihine ve suyun analiz raporuna bak.",
    "Hijyen kontrolleri düzenli ve kayıtlı, su deposu temizlenmiş.",
    "Kontroller yapılıyor ama kayıt eksik.",
    "Hiçbir kontrol yapılmıyor.",
  ],

  // 11 Acil durum haberleşmesi
  "haberlesme.01": [
    "Elektriği kesilmiş gibi düşün: anons sistemi ya da alarm aküyle veya jeneratörle çalışıyor mu? Görevliye sor, mümkünse dene.",
    "Elektrik kesilse de anons ya da alarm çalışıyor ve denenmiş.",
    "Sistem var ama yedek gücü yok ya da hiç denenmemiş.",
    "Elektrik kesilince haber verecek hiçbir sistem kalmıyor.",
  ],
  "haberlesme.02": [
    "Telefonlar ve internet çekmezse ekipler birbirine nasıl ulaşacak? Telsiz, haberci ya da önceden belirlenmiş buluşma noktası var mı?",
    "Alternatif yol belirli ve herkes biliyor (telsiz, haberci, buluşma noktası).",
    "Bir fikir var ama yazılı değil ya da ekipman eksik.",
    "Telefon çekmezse ne yapılacağı belli değil.",
  ],
  "haberlesme.03": [
    "Acil durumda aranacak kişilerin listesi (yöneticiler, ekipler, servis, kurumlar) var mı? Kâğıda basılmış bir kopyası nerede?",
    "Liste güncel ve basılı kopyası herkesin bildiği bir yerde.",
    "Liste var ama yalnızca telefonda ya da güncel değil.",
    "Böyle bir liste yok.",
  ],
  "haberlesme.04": [
    "Acil durumda aileleri ve yakınları kim, hangi yolla (SMS, uygulama, telefon) bilgilendirecek? Bunun yazılı bir sorumlusu var mı?",
    "Sorumlu kişi ve kanal belirli, hazır mesaj taslakları var.",
    "Kanal belli ama sorumlu kişi belirlenmemiş.",
    "Kimin haber vereceği belli değil.",
  ],
  "haberlesme.05": [
    "Telsiz, yedek telefon ya da toplu mesaj sistemi son bir yılda gerçekten denendi mi? Tatbikat raporuna bak.",
    "Son 12 ayda denenmiş ve sonuç kaydedilmiş.",
    "Denenmiş ama kayıt yok ya da sorunlar giderilmemiş.",
    "Hiç denenmemiş.",
  ],
  "haberlesme.06": [
    "Aileye sor: deprem olursa ve telefonlar çekmezse nerede buluşacaksınız? Başka şehirde haberleşme için aranacak bir yakınınız belirli mi?",
    "Buluşma yeri ve il dışı irtibat kişisi belirli, ailedeki herkes biliyor.",
    "Konuşulmuş ama herkes bilmiyor ya da yalnızca biri belirli.",
    "Hiç konuşulmamış.",
  ],

  // 12 İş sürekliliği ve toparlanma
  "sureklilik.01": [
    "Yönetime sor: hangi işler durursa kurum ciddi zarar görür (ör. maaş, yemek, ders, üretim)? Her biri en fazla kaç gün durabilir? Yazılı mı?",
    "Kritik işler ve kabul edilebilir kesinti süreleri yazılı olarak belirlenmiş.",
    "Kritik işler biliniyor ama süreler belirlenmemiş ya da yazılı değil.",
    "Hiç düşünülmemiş.",
  ],
  "sureklilik.02": [
    "Muhasebe, bilgi işlem, müdür gibi kilit görevlerdeki kişi yarın gelemezse işi kim yapar? Yedekler belirli ve işi biliyor mu?",
    "Her kilit görevin yedeği belirli ve işi yapabiliyor.",
    "Bazı görevlerin yedeği var.",
    "Kilit kişiler olmazsa iş duruyor.",
  ],
  "sureklilik.03": [
    "Bina kullanılamazsa (hasar, yangın, su baskını) iş nerede ve nasıl devam eder? Alternatif yer, uzaktan çalışma ya da uzaktan eğitim planı var mı?",
    "Alternatif yer ya da yöntem yazılı olarak belirlenmiş ve hazırlığı yapılmış.",
    "Fikir var ama hazırlık yapılmamış.",
    "Bina kullanılamazsa ne yapılacağı belli değil.",
  ],
  "sureklilik.04": [
    "Yemek, servis, bilgi işlem gibi kritik tedarikçiler aksarsa ne olur? Yedek tedarikçi var mı? Sözleşmelerde afet maddesi var mı?",
    "Kritik tedarikçilerin yedeği var ya da sözleşmelerde afet durumu düzenlenmiş.",
    "Bazıları için var.",
    "Tek tedarikçiye bağlılar ve hiçbir önlem yok.",
  ],
  "sureklilik.05": [
    "Kriz anında karar verecek ekip kimlerden oluşuyor? Yönetici ulaşılamazsa yetki sırayla kime geçiyor? Yazılı mı?",
    "Kriz ekibi ve yetki devri sırası yazılı ve ekip bunu biliyor.",
    "Ekip belli ama yetki devri sırası yazılı değil.",
    "Belirli bir kriz ekibi yok.",
  ],
  "sureklilik.06": [
    "Öğrenci, personel ya da müşteri kayıtları, sözleşmeler ve iletişim bilgileri binaya girilemezse başka bir yerden açılabiliyor mu?",
    "Güncel kopyalar bina dışından (bulut ya da başka yer) erişilebilir ve denenmiş.",
    "Kopya var ama güncel değil ya da erişim hiç denenmemiş.",
    "Kayıtlar yalnızca binadaki bilgisayarda ya da kâğıtta.",
  ],
};

import type { SegmentId } from "./types";
import { variant } from "./variants";

export const GUIDE: Record<string, ItemGuide> = Object.fromEntries(
  Object.entries(RAW).map(([id, [look, ok, partial, bad]]) => [id, { look, ok, partial, bad }]),
);

/** Olasılık ve şiddet ölçeğinin sade açıklaması. */
export const LIKELIHOOD_TEXT = ["", "Çok düşük: neredeyse hiç olmaz", "Düşük: yıllar içinde bir olabilir", "Orta: olabilir, örnekleri var", "Yüksek: büyük ihtimalle olur", "Çok yüksek: her an olabilir"];
export const SEVERITY_TEXT = ["", "Çok hafif: küçük aksaklık", "Hafif: basit yaralanma ya da kısa kesinti", "Orta: tedavi gerektiren yaralanma", "Ağır: kalıcı hasar, ağır yaralanma", "Çok ağır: can kaybı riski"];

/** Kurum türüne göre rehber: şirket ve ev için yazılmış metin varsa o, yoksa ana metin. */
export function guideFor(itemId: string, segment: SegmentId): ItemGuide | undefined {
  const v = variant(itemId, segment);
  if (v) return { look: v.look, ok: v.ok, partial: v.partial, bad: v.bad };
  const g = GUIDE[itemId];
  if (!g || segment === "okul") return g;
  const fix = (t: string) => t.replace("Öğrenci, personel ya da müşteri", "Personel ya da müşteri");
  return { look: fix(g.look), ok: fix(g.ok), partial: fix(g.partial), bad: fix(g.bad) };
}
