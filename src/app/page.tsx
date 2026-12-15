import Link from "next/link";
import { AREAS, CHECKLIST } from "@/core/checklist";
import { CHAINS } from "@/core/siper";
import { SCENARIOS } from "@/core/scenarios";
import HeroTwin from "@/components/landing/HeroTwin";
import PhoneStory from "@/components/landing/PhoneStory";
import PilotForm from "@/components/landing/PilotForm";
import Reveal from "@/components/landing/Reveal";
import s from "./landing.module.css";

const FEATURES = [
  { icon: "scan", t: "Saha taraması", d: "Tek soru, üç büyük düğme. Her cevaba fotoğraf kanıtı eklenir; sorun varsa yeri ve notu da yazılır." },
  { icon: "score", t: "Puan ve rapor", d: "12 alanda puan, her bulgu için son tarih. Rapor tek tuşla PDF olur." },
  { icon: "check", t: "Eylem takibi", d: "Her bulguya sorumlu ve maliyet atanır. Ne yapıldığı yazılıp fotoğrafı eklenmeden kapanmaz." },
  { icon: "pulse", t: "Nabız", d: "Güvendeyim, yardım lazım, mahsur kaldım. Haber alınamayanlar isim isim listelenir; olay bitince rapor hazır." },
  { icon: "bell", t: "Veli ekranı", d: "Veli, çocuğunun sınıfının yoklamasını ve teslim noktasını okulu aramadan görür." },
  { icon: "badge", t: "Hazırlık seviyesi", d: "Temel, İleri, Örnek. Tarama bitmeden ve açık kritik bulgu varken seviye verilmez." },
  { icon: "map", t: "Konum tehlikesi", d: "Kampüsün ilçesinden taşkın, heyelan, yangın riski kendiliğinden gelir; deprem için resmî tehlike haritasındaki ivme değeri işlenir." },
  { icon: "team", t: "Ekip ve roller", d: "Müdür, değerlendirici, öğretmen, veli. Herkes yalnızca kendi işini ve kendi kampüsünü görür." },
  { icon: "lock", t: "KVKK ve güvenlik", d: "Kurumlar birbirinin verisini göremez. Öğrenci adı tutulmaz; veli yalnızca sınıfının durumunu görür." },
];

const AI = [
  { t: "Asistan", d: "Kurumun kendi bulgularını bilerek cevap verir: “Tatbikattan önce neyi kapatmalıyız?”" },
  { t: "Fotoğraf kontrolü", d: "Çekilen fotoğrafa bakar, maddeye uygun görünüp görünmediğini gerekçesiyle söyler." },
  { t: "Plan ve rapor taslağı", d: "Acil durum planı, tatbikat senaryosu ve yönetici raporu için ilk taslağı yazar." },
  { t: "Senaryo anlatıcısı", d: "Deprem ya da yangın anını kurumun kendi eksikleriyle adım adım anlatır." },
];

const EASY = [
  { n: "01", t: "Yol gösterici", d: "Panelde her zaman tek bir “sıradaki adım” durur. Ne yapacağınızı düşünmezsiniz." },
  { n: "02", t: "Ekran ekran yardım", d: "Her ekranın üstünde ne işe yaradığını anlatan kısa not. Okuyup “Anladım” dersiniz." },
  { n: "03", t: "Rehber", d: "Tatbikat adımları, acil durum planı, toplanma alanı, afet çantası ve aranabilir sözlük." },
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
          <a href="#siper">SİPER</a>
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
        <div className={s.heroInner}>
          <div className={s.heroText}>
            <p className={s.kicker} data-reveal><b>Yeni</b> SİPER güvenlik zekası ve yapay zeka asistanı</p>
            <h1 data-reveal>
              Riski bul.<br />Kapat. <span>Kanıtla.</span>
            </h1>
            <p className={s.lede} data-reveal>
              Okullar, kurumlar ve aileler için risk ve dayanıklılık platformu. Riski sahada fotoğrafıyla bulur, zayıf halkayı
              ve senaryoyu gösterir, sorumlusuyla kapatır; kriz anında herkesin durumunu dakikasında ortaya koyar.
            </p>
            <div className={s.ctas} data-reveal>
              <a href="#pilot" className={s.btnPrimary}>Ücretsiz pilot başvurusu</a>
              <Link href="/demo" className={s.btnGhost}>Tanıtımı gez →</Link>
            </div>
            <dl className={s.facts} data-reveal>
              <div><dt>{AREAS.length}</dt><dd>alan</dd></div>
              <div><dt>{CHECKLIST.length}+</dt><dd>kontrol</dd></div>
              <div><dt>{CHAINS.length}</dt><dd>risk zinciri</dd></div>
              <div><dt>{SCENARIOS.length}</dt><dd>senaryo</dd></div>
            </dl>
          </div>
          <div className={s.heroVisual} data-reveal>
            <HeroTwin />
          </div>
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

      <section id="siper" className={s.section}>
        <p className={s.eyebrow} data-reveal>SİPER · güvenlik zekası ve simülasyon</p>
        <h2 data-reveal>Kontrol listesinden<br />güvenlik zekasına.</h2>
        <div className={s.bento}>
          <article className={`${s.bcard} ${s.bWide}`} data-reveal>
            <div className={s.bText}>
              <span className={s.bTag}>01 · Güvenlik analizi</span>
              <h3>Tek zayıf halka bütün zinciri koparır.</h3>
              <p>Bulgular {CHAINS.length} risk zincirine bağlanır: tahliye, yangın, deprem, iletişim, ilk yardım… Zinciri koparan halka en üstte görünür.</p>
            </div>
            <div className={s.chain} aria-hidden="true">
              <span className={s.lnOk}>Alarm</span><i />
              <span className={s.lnOk}>Duyuru</span><i />
              <span className={s.lnBad}>Kaçış yolu</span><i className={s.iBad} />
              <span className={s.lnWeak}>Toplanma</span><i />
              <span className={s.lnOk}>Yoklama</span>
            </div>
          </article>
          <article className={s.bcard} data-reveal>
            <span className={s.bTag}>02 · Senaryo üretimi</span>
            <h3>“Şimdi deprem olsa?”</h3>
            <p>{SCENARIOS.length} senaryo, adım adım: hangi adım sağlam, hangisi kırılıyor.</p>
            <ul className={s.steps} aria-hidden="true">
              <li><span className={s.stOk} />Sarsıntı anı<em>sağlam</em></li>
              <li><span className={s.stBad} />Tahliye<em>kırık</em></li>
              <li><span className={s.stWeak} />Toplanma<em>zayıf</em></li>
              <li><span className={s.stOk} />Haberleşme<em>sağlam</em></li>
            </ul>
          </article>
          <article className={s.bcard} data-reveal>
            <span className={s.bTag}>03 · Dijital tesis</span>
            <h3>Bina, kat kat.</h3>
            <p>Bulgular 3B kampüs modelinde blok ve katına oturur; sarsıntı anı canlandırılır.</p>
            <svg className={s.iso} viewBox="0 0 230 130" aria-hidden="true">
              <polygon points="150,85 180,100 180,125 150,110" fill="#1a1a19" stroke="#3a3835" />
              <polygon points="180,100 214,83 214,108 180,125" fill="#232220" stroke="#3a3835" />
              <polygon points="150,85 184,68 214,83 180,100" fill="#2c2b28" stroke="#3a3835" />
              <polygon points="20,40 80,70 80,125 20,95" fill="#1a1a19" stroke="#3a3835" />
              <polygon points="80,70 140,40 140,95 80,125" fill="#232220" stroke="#3a3835" />
              <polygon points="20,40 80,10 140,40 80,70" fill="#2c2b28" stroke="#3a3835" />
              <polygon points="20,58 80,88 80,106 20,76" fill="rgba(226,84,28,0.32)" />
              <g stroke="#3a3835">
                <line x1="20" y1="58" x2="80" y2="88" /><line x1="20" y1="76" x2="80" y2="106" />
                <line x1="80" y1="88" x2="140" y2="58" /><line x1="80" y1="106" x2="140" y2="76" />
              </g>
              <circle cx="50" cy="82" r="9" fill="none" stroke="#e2541c" strokeOpacity="0.55" />
              <circle cx="50" cy="82" r="4.5" fill="#e2541c" />
              <circle cx="112" cy="72" r="4.5" fill="#d9a21b" />
              <circle cx="182" cy="84" r="4.5" fill="#3fd08a" />
            </svg>
          </article>
          <article className={`${s.bcard} ${s.bWide}`} data-reveal>
            <div className={s.bText}>
              <span className={s.bTag}>04 · Önlem optimizasyonu</span>
              <h3>Bütçe sınırlıysa, önce bunlar.</h3>
              <p>Kritik bulgular öne alınır; kalan bütçe, riski en çok düşüren işlere sırayla dağıtılır.</p>
            </div>
            <div className={s.opt} aria-hidden="true">
              <div className={s.optChips}><span>Düşük</span><span className={s.optOn}>Orta</span><span>Yüksek</span></div>
              <div className={s.optRow}><span>Acil çıkış kilidini sök</span><i style={{ width: "92%" }} /></div>
              <div className={s.optRow}><span>Toplanma alanını işaretle</span><i style={{ width: "64%" }} /></div>
              <div className={s.optRow}><span>Yoklama listesini dağıt</span><i style={{ width: "48%" }} /></div>
            </div>
          </article>
        </div>
      </section>

      <section className={s.section}>
        <div className={s.aiSplit}>
          <div>
            <p className={s.eyebrow} data-reveal>Yapay zeka asistanı</p>
            <h2 data-reveal>Soran, gören,<br />yazan bir yardımcı.</h2>
            <ul className={s.aiList}>
              {AI.map((a) => (
                <li key={a.t} data-reveal>
                  <span className={s.aiMark} aria-hidden="true">✦</span>
                  <div><h3>{a.t}</h3><p>{a.d}</p></div>
                </li>
              ))}
            </ul>
            <p className={s.note} data-reveal>Öneri verir, karar insanda kalır. Yüz görünen fotoğraflarda KVKK uyarısı yapar.</p>
          </div>
          <div className={s.chat} data-reveal aria-label="Örnek asistan konuşması">
            <div className={s.twinBar}>
              <span className={s.twinDots} aria-hidden="true"><i /><i /><i /></span>
              <span>SİPER Asistan</span>
              <em>Örnek görünüm</em>
            </div>
            <div className={s.chatBody}>
              <p className={s.qBubble}>Deprem tatbikatından önce neyi kapatmalıyız?</p>
              <div className={s.aBubble}>
                <p>Tatbikat tahliye zincirine dayanıyor ve zincir bir yerde kırık. Önce şu üçü:</p>
                <ol>
                  <li><b>A blok 1. kat acil çıkış</b>: kilit sökülmeli, kritik.</li>
                  <li><b>Toplanma alanı</b>: tabela yok, yerini herkes bilmiyor.</li>
                  <li><b>Sınıf yoklama listesi</b>: öğretmenlerde güncel değil.</li>
                </ol>
              </div>
              <div className={s.verdict}>
                <div className={s.vImg} aria-hidden="true" />
                <div>
                  <span className={s.vTag}>Fotoğraf kontrolü</span>
                  <b>Yangın söndürücü: uygun görünüyor</b>
                  <small>Askıda, önü açık, basınç göstergesi yeşilde. Güven: orta.</small>
                </div>
              </div>
            </div>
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

      <section className={s.section}>
        <p className={s.eyebrow} data-reveal>Bilmeyen de kullanır</p>
        <h2 data-reveal>Acil durum planı hiç yazmamış biri<br />ilk günden kullanabilir.</h2>
        <div className={s.easy}>
          {EASY.map((e) => (
            <div key={e.t} data-reveal>
              <span className={s.num}>{e.n}</span>
              <h3>{e.t}</h3>
              <p>{e.d}</p>
            </div>
          ))}
        </div>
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
        <h2 data-reveal>Seviye bir etiket değil,<br />hazırlığın sonucu.</h2>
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
