import Link from "next/link";
import { AREAS, CHECKLIST } from "@/core/checklist";
import PhoneStory from "@/components/landing/PhoneStory";
import PilotForm from "@/components/landing/PilotForm";
import Reveal from "@/components/landing/Reveal";
import s from "./landing.module.css";

const FEATURES = [
  { icon: "scan", t: "Saha taraması", d: "Değerlendirici telefonla, madde madde gezer. Fotoğraf çeker, olasılık ve şiddeti işaretler. İnternet yoksa da çalışır." },
  { icon: "score", t: "Puan ve rapor", d: "12 alanda puan, her bulgu için son tarih. İmzalı rapor tek tuşla PDF olur." },
  { icon: "check", t: "Eylem takibi", d: "Her bulguya sorumlu atanır. Bulgu, ne yapıldığı yazılıp fotoğrafı eklenmeden kapanmaz." },
  { icon: "pulse", t: "Nabız", d: "Deprem anında tek tuş: Güvendeyim, yardım lazım, mahsur kaldım. Kim nerede, dakikasında bilinir." },
  { icon: "bell", t: "Veli bildirimi", d: "Çocuğunuz güvende mi, nereden teslim alacaksınız? Okulu aramadan öğrenirsiniz." },
  { icon: "badge", t: "Hazırlık seviyesi", d: "Temel, İleri, Örnek. Tarama bitmeden ve açık kritik bulgu varken seviye verilmez." },
  { icon: "map", t: "Konum tehlikesi", d: "Kampüsün ilçesinden taşkın, heyelan, yangın riski kendiliğinden gelir; deprem için AFAD haritasındaki ivme değeri işlenir." },
  { icon: "team", t: "Ekip ve roller", d: "Müdür, değerlendirici, öğretmen, veli. Herkes yalnızca kendi işini ve kendi kampüsünü görür." },
  { icon: "lock", t: "KVKK ve güvenlik", d: "Kurumlar birbirinin verisini göremez. Öğrenci adı tutulmaz; veli yalnızca sınıfının durumunu görür." },
];

const AUDIENCES = [
  { t: "Okullar", d: "Özel okullar ve kolej zincirleri. Kampüs kampüs puan, veliye anında bilgi." },
  { t: "Kurumlar", d: "Holdingler ve çok lokasyonlu şirketler. Kriz anında binlerce çalışanın durumu tek ekranda." },
  { t: "KOBİ'ler", d: "Üç görevle Temel seviyeye ulaşan sade bir yol. İş güvenliği firmanızla birlikte." },
  { t: "Aileler", d: "Evin puanı, deprem çantası, toplanma noktası ve Nabız çemberi." },
];

const RULES = [
  { t: "Ekipman satmayız.", d: "Değerlendirdiğimiz kuruma kamera, kilit, söndürücü satmayız. Bulgumuz satış fırsatı değildir." },
  { t: "Kanıtsız kapanış yok.", d: "Bir bulgu, ne yapıldığı yazılmadan ve kayda geçmeden kapatılamaz." },
  { t: "Kritik açıkken seviye yok.", d: "Ortalama ne kadar yüksek olursa olsun, tek bir hayati eksik varken hazırlık seviyesi verilmez." },
  { t: "Veri kurumundur.", d: "KVKK'ya uygun saklanır; bir kurum başka kurumun hiçbir verisini göremez." },
];

function Icon({ name }: { name: string }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      {name === "scan" && <><path {...p} d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" /><path {...p} d="M7 12h10" /></>}
      {name === "score" && <><path {...p} d="M5 19V11M12 19V5M19 19v-5" /></>}
      {name === "check" && <><rect {...p} x="4" y="4" width="16" height="16" rx="2" /><path {...p} d="m8 12 3 3 5-6" /></>}
      {name === "pulse" && <path {...p} d="M3 12h4l2-5 4 10 2-5h6" />}
      {name === "bell" && <><path {...p} d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" /><path {...p} d="M10 20a2 2 0 0 0 4 0" /></>}
      {name === "badge" && <><circle {...p} cx="12" cy="9" r="5" /><path {...p} d="m9 13-1.5 7L12 18l4.5 2L15 13" /></>}
      {name === "map" && <><path {...p} d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z" /><path {...p} d="M9 4v14M15 6v14" /></>}
      {name === "team" && <><circle {...p} cx="9" cy="9" r="3" /><circle {...p} cx="17" cy="10" r="2.3" /><path {...p} d="M3.5 19a5.5 5.5 0 0 1 11 0M14.5 19a4 4 0 0 1 6.5-3" /></>}
      {name === "lock" && <><rect {...p} x="5" y="11" width="14" height="9" rx="2" /><path {...p} d="M8 11V8a4 4 0 0 1 8 0v3" /></>}
    </svg>
  );
}

export default function Home() {
  return (
    <div className={s.page}>
      <Reveal />
      <header className={s.nav}>
        <Link href="/" className={s.brand}>risk avcısı<span>.</span></Link>
        <nav aria-label="Sayfa">
          <a href="#nasil">Nasıl çalışır</a>
          <a href="#kimler">Kimler için</a>
          <a href="#belge">Seviyeler</a>
          <a href="#pilot">Pilot</a>
          <Link href="/demo">Tanıtım</Link>
        </nav>
        <Link href="/giris" className={s.navBtn}>Giriş</Link>
      </header>

      <section className={s.hero}>
        <div className={s.grid} aria-hidden="true" />
        <div className={s.glow} aria-hidden="true" />
        <p className={s.kicker} data-reveal>Okullar, kurumlar ve aileler için risk platformu</p>
        <h1 data-reveal>
          Riski bul.<br />Kapat. <span>Kanıtla.</span>
        </h1>
        <p className={s.lede} data-reveal>
          Binanın çevresinden yangın kapısına, çocuk korumadan siber güvenliğe; riski sahada bulur, sorumlusuyla kapatır,
          deprem anında herkesin durumunu dakikasında gösteririz.
        </p>
        <div className={s.ctas} data-reveal>
          <a href="#pilot" className={s.btnPrimary}>Ücretsiz pilot başvurusu</a>
          <Link href="/demo" className={s.btnGhost}>Tanıtımı gez →</Link>
        </div>
        <p className={s.note} data-reveal>Risk Avcısı acil yardım hizmeti değildir. Acil durumda 112&apos;yi arayın.</p>
      </section>

      <div className={s.marquee} aria-label="Değerlendirme alanları">
        <div className={s.track}>
          {[...AREAS, ...AREAS].map((a, i) => (
            <span key={i}>{a.name}</span>
          ))}
        </div>
      </div>

      <section className={s.section}>
        <p className={s.eyebrow} data-reveal>Neden şimdi</p>
        <h2 data-reveal>Depremi durduramayız.<br />Kilitli kapıyı bugün açabiliriz.</h2>
        <div className={s.stats}>
          <div data-reveal>
            <strong>53.537</strong>
            <p>6 Şubat 2023 depremlerinde hayatını kaybeden vatandaşımız.</p>
            <span>Kaynak: İçişleri Bakanlığı açıklaması, Şubat 2024</span>
          </div>
          <div data-reveal>
            <strong>1.295</strong>
            <p>Depremden etkilenen 11 ilde kullanılamaz hâle gelen okul.</p>
            <span>Kaynak: MEB, “Asrın Gayreti: Maarifin İyileştirici Gücü” raporu, 2026</span>
          </div>
          <div data-reveal>
            <strong>700</strong>
            <p>Türkiye’de bilinen diri fay sayısı. 2013’teki haritada bu sayı 485’ti.</p>
            <span>Kaynak: MTA, Türkiye Diri Fay Haritası 2026</span>
          </div>
        </div>
      </section>

      <section className={s.section}>
        <p className={s.eyebrow} data-reveal>Tek platform</p>
        <h2 data-reveal>Güvenlik dağınık olmasın.<br />Hepsi tek yerde.</h2>
        <div className={s.cards}>
          {FEATURES.map((f) => (
            <article key={f.t} className={s.card} data-reveal>
              <span className={s.cardIcon}><Icon name={f.icon} /></span>
              <h3>{f.t}</h3>
              <p>{f.d}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="nasil" className={s.storyWrap}>
        <PhoneStory />
      </section>

      <section id="kimler" className={s.section}>
        <p className={s.eyebrow} data-reveal>Kimler için</p>
        <h2 data-reveal>Aynı yöntem,<br />dört ayrı dünya.</h2>
        <div className={s.audience}>
          {AUDIENCES.map((a, i) => (
            <div key={a.t} data-reveal>
              <span className={s.num}>0{i + 1}</span>
              <h3>{a.t}</h3>
              <p>{a.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={s.section}>
        <div className={s.split}>
          <div>
            <p className={s.eyebrow} data-reveal>Yöntem</p>
            <h2 data-reveal>{AREAS.length} alan.<br />{CHECKLIST.length}+ kontrol.</h2>
            <p className={s.body} data-reveal>
              Her madde yönetmeliğe ya da standarda dayanır: 6331 sayılı İSG Kanunu, Binaların Yangından Korunması Hakkında
              Yönetmelik, MEB çocuk güvenliği protokolü, ISO 31000 ve 22301. Her bulgu olasılık ve şiddetle puanlanır,
              kapanma süresi kendiliğinden belirlenir.
            </p>
            <ul className={s.levels} data-reveal>
              <li><span className={s.lvKritik} />Kritik <em>7 gün</em></li>
              <li><span className={s.lvYuksek} />Yüksek <em>30 gün</em></li>
              <li><span className={s.lvOrta} />Orta <em>90 gün</em></li>
            </ul>
          </div>
          <ol className={s.areas}>
            {AREAS.map((a) => (
              <li key={a.id} data-reveal>
                <span>{String(a.no).padStart(2, "0")}</span>
                {a.name}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="belge" className={s.section}>
        <p className={s.eyebrow} data-reveal>Hazırlık seviyesi</p>
        <h2 data-reveal>Bayrak asmak kolay.<br />Hak etmek değil.</h2>
        <div className={s.certs}>
          <div data-reveal><span>Temel</span><strong>60+</strong><p>Açık kritik bulgu yok.</p></div>
          <div data-reveal><span>İleri</span><strong>75+</strong><p>Son 12 ayda tatbikat, açık yüksek bulgu yok.</p></div>
          <div data-reveal className={s.certTop}><span>Örnek</span><strong>90+</strong><p>Hiçbir alan 70&apos;in altında değil, Nabız test edilmiş.</p></div>
        </div>
        <p className={s.note} data-reveal>Seviye yalnızca tamamlanmış taramaya verilir. İleri ve Örnek için açık yüksek bulgu da olmamalıdır. Hazırlık seviyesi resmî belge, AFAD onayı veya akredite sertifika değildir.</p>
      </section>

      <section className={s.section}>
        <p className={s.eyebrow} data-reveal>İlkelerimiz</p>
        <h2 data-reveal>Pazarlık etmediğimiz dört şey.</h2>
        <div className={s.rules}>
          {RULES.map((r) => (
            <div key={r.t} data-reveal>
              <h3>{r.t}</h3>
              <p>{r.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="pilot" className={s.pilot}>
        <div className={s.glow2} aria-hidden="true" />
        <div className={s.pilotInner}>
          <div>
            <p className={s.eyebrow} data-reveal>Pilot programı</p>
            <h2 data-reveal>İlk değerlendirme<br />bizden.</h2>
            <p className={s.body} data-reveal>
              Sınırlı sayıda okul ve kurumla ücretsiz pilot yapıyoruz: saha taraması, rapor, bir dönem eylem takibi ve bir Nabız
              tatbikatı. Karşılığında dürüst geri bildiriminizi istiyoruz.
            </p>
          </div>
          <PilotForm />
        </div>
      </section>

      <footer className={s.footer}>
        <span className={s.brand}>risk avcısı<span>.</span></span>
        <p>Riski bul. Kapat. Kanıtla.</p>
        <p className={s.small}>Risk Avcısı resmi denetimlerin, yapı güvenliği incelemesinin ya da iş güvenliği uzmanı değerlendirmesinin yerine geçmez. Acil durumda 112&apos;yi arayın.</p>
        <p className={s.small}><Link href="/gizlilik">Gizlilik ve KVKK</Link> · © {new Date().getFullYear()} Risk Avcısı</p>
      </footer>
    </div>
  );
}
