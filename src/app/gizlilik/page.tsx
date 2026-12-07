import Link from "next/link";
import type { Metadata } from "next";
import s from "./gizlilik.module.css";

export const metadata: Metadata = { title: "Gizlilik ve KVKK · Risk Avcısı" };

// Not: veri sorumlusunun unvanı, adresi ve iletişim e-postası şirket kurulunca doldurulacak.
const CONTROLLER = "[Veri sorumlusu unvanı ve adresi — eklenecek]";
const CONTACT = "[iletişim e-postası — eklenecek]";

export default function Gizlilik() {
  return (
    <main className={s.page}>
      <Link href="/" className="wordmark" style={{ fontSize: 22 }}>risk avcısı<span>.</span></Link>
      <h1>Gizlilik politikası ve KVKK aydınlatma metni</h1>
      <p className={s.meta}>Son güncelleme: 7 Aralık 2026</p>

      <section>
        <h2>1. Veri sorumlusu</h2>
        <p>6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında veri sorumlusu: {CONTROLLER}. İletişim: {CONTACT}.</p>
        <p>Kurumlar (okul, şirket, işletme) Risk Avcısı'nı kendi çalışanları, öğrencileri ve velileri için kullandığında, o kurumun verisi bakımından kurum veri sorumlusu, Risk Avcısı ise veri işleyendir.</p>
      </section>

      <section>
        <h2>2. Hangi verileri işliyoruz</h2>
        <ul>
          <li><b>Hesap bilgileri:</b> ad soyad, e-posta adresi, şifre (şifre bizde açık hâliyle tutulmaz; kimlik doğrulama hizmeti tarafından şifrelenerek saklanır).</li>
          <li><b>Kurum bilgileri:</b> kurum ve kampüs adları, kullanıcı rolleri, atandığı kampüs ve sınıflar.</li>
          <li><b>Risk değerlendirmesi:</b> saha taraması cevapları, notlar, bina ve ekipman fotoğrafları, bulgular ve kapanış kanıtları.</li>
          <li><b>Nabız (afet anı yoklaması):</b> “güvendeyim / yardım lazım / mahsur kaldım” durumu, zamanı ve isteğe bağlı not. Konum yalnızca kullanıcı nota yazarsa kaydedilir.</li>
          <li><b>Sınıf yoklaması:</b> sınıf adı, mevcut ve toplam sayısı, veli teslim noktası. Öğrencilerin adı tutulmaz.</li>
          <li><b>Pilot başvurusu:</b> ad, kurum, telefon, e-posta ve not.</li>
        </ul>
      </section>

      <section>
        <h2>3. Hangi amaçla ve hangi hukuki sebeple</h2>
        <p>Veriler; hizmetin sunulması, risklerin tespiti ve takibi, afet ve acil durumda kişilerin durumunun yetkililere ve velilere bildirilmesi, raporlama ve hesap güvenliği amaçlarıyla işlenir. Hukuki sebepler: sözleşmenin kurulması ve ifası (KVKK m.5/2-c), veri sorumlusunun hukuki yükümlülüğü (m.5/2-ç), bir hakkın tesisi ve korunması (m.5/2-e), meşru menfaat (m.5/2-f) ve gerektiğinde açık rıza. Afet anında hayatın korunması için zorunlu işlemler m.5/2-b kapsamındadır.</p>
      </section>

      <section>
        <h2>4. Nerede saklanıyor, kimlerle paylaşılıyor</h2>
        <p>Veriler Google Firebase altyapısında (Cloud Firestore veritabanı Avrupa bölgesinde) saklanır; kimlik doğrulama hizmeti ve barındırma (Vercel) yurt dışındaki sunucuları kullanabilir. Bu nedenle verileriniz KVKK m.9 çerçevesinde yurt dışına aktarılabilir. Verileriniz reklam amacıyla kullanılmaz ve satılmaz. Bir kurumun verisini yalnızca o kurumdaki yetkili kullanıcılar görür; kurumlar birbirinin verisine erişemez.</p>
      </section>

      <section>
        <h2>5. Ne kadar süre saklanıyor</h2>
        <p>Hesap ve kurum verileri hesap silinene kadar; risk raporları, kurumun yasal ispat yükümlülükleri için kurum hesabı açık kaldığı sürece saklanır. Hesabınızı uygulama içinden (Hesap → Hesabı sil) silebilirsiniz; kurucu hesabı silindiğinde kurumun tüm verisi de silinir.</p>
      </section>

      <section>
        <h2>6. Haklarınız</h2>
        <p>KVKK m.11 uyarınca verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, amacını öğrenme, aktarıldığı kişileri bilme, düzeltilmesini veya silinmesini isteme, itiraz etme ve zararın giderilmesini talep etme haklarına sahipsiniz. Taleplerinizi {CONTACT} adresine iletebilirsiniz; en geç 30 gün içinde yanıtlanır.</p>
      </section>

      <section>
        <h2>7. Çocukların verisi</h2>
        <p>Risk Avcısı öğrencilere hesap açmaz ve öğrenci adı tutmaz. Velilere yalnızca kendi çocuklarının sınıfına ait toplu yoklama bilgisi gösterilir.</p>
      </section>

      <section>
        <h2>8. Önemli not</h2>
        <p>Risk Avcısı acil yardım hizmeti değildir; acil durumda 112&apos;yi arayın. Raporlar resmi denetimlerin, yapı güvenliği incelemesinin ya da iş güvenliği uzmanı değerlendirmesinin yerine geçmez.</p>
      </section>

      <p><Link href="/">← Ana sayfa</Link></p>
    </main>
  );
}
