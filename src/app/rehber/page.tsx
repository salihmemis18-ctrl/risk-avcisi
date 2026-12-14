"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import Shell from "@/components/Shell";
import type { SegmentId } from "@/core/types";
import s from "./rehber.module.css";

/** Sade dilde sözlük. Teknik terimler uygulamada geçtiği haliyle. */
const SOZLUK: { term: string; text: string }[] = [
  { term: "Acil aydınlatma", text: "Elektrik kesilince kendiliğinden yanan lambalar. Karanlıkta çıkış yolunu gösterir. Test düğmesine basınca yanmalı." },
  { term: "Acil çıkış", text: "Tehlike anında binadan çıkmak için ayrılmış kapı. Hiçbir zaman kilitli, zincirli ya da önü kapalı olmamalı." },
  { term: "Acil durum planı", text: "Olay anında kim ne yapar, nereye gidilir, kime haber verilir sorularının yazılı cevabı. Aşağıda “Acil durum planı nedir?” bölümüne bakın." },
  { term: "Bulgu", text: "Taramada “Uygun değil” ya da “Kısmen” dediğiniz her madde. Yani düzeltilmesi gereken bir eksik." },
  { term: "Çök-kapan-tutun", text: "Deprem anındaki hareket: yere çök, başını ve enseni koru, sağlam bir eşyaya tutun. Sarsıntı bitene kadar kaçmaya çalışma." },
  { term: "Destek elemanı", text: "Olay anında görevi olan çalışan: söndürme, kurtarma, koruma (tahliye) ve ilk yardım ekipleri. İşyerlerinde kanunen atanır ve eğitim alır." },
  { term: "Doğrulama (onay)", text: "Kritik bir bulgu kapatıldığında, kapatan kişiden başka birinin gerçekten düzeldiğini onaylaması. Kendi işini kendin onaylayamazsın." },
  { term: "Hazırlık seviyesi", text: "Temel, İleri, Örnek. Puan, açık bulgular, tatbikat ve Nabız denemesine göre verilir. Resmî bir belge değildir; nerede durduğunuzu gösterir." },
  { term: "İş sürekliliği", text: "Bir olaydan sonra işin ne kadar sürede ve nasıl yeniden başlayacağı. Yedek kişi, yedek yer, yedek kayıt gibi önlemler." },
  { term: "Kaçak akım rölesi", text: "Elektrik panosundaki, kaçak olunca elektriği saniyeden kısa sürede kesen sigorta. Çarpılmayı ve elektrik yangınını önler. Üzerindeki “T” test düğmesiyle denenir." },
  { term: "Kaçış yolu", text: "Herhangi bir noktadan binanın dışına ya da güvenli bir alana giden yol: koridor, merdiven, acil çıkış. Üzerinde engel olmamalı, yönü işaretli olmalı." },
  { term: "Kapsam dışı", text: "Madde sizin yeriniz için geçerli değilse (ör. binada asansör yoksa asansör sorusu). Puana girmez." },
  { term: "Kanıt", text: "Bir bulgunun gerçekten düzeltildiğini gösteren fotoğraf ya da açıklama. Kanıtsız kapanış kabul edilmez." },
  { term: "Kat krokisi (kaçış krokisi)", text: "Her katta asılı, “buradasınız” işaretli, çıkışları ve toplanma alanını gösteren basit plan." },
  { term: "Kısmen", text: "Önlem var ama eksik ya da her zaman uygulanmıyor. Örneğin çıkış kapısı açık ama önüne bazen malzeme konuyor." },
  { term: "Nabız", text: "Olay ya da tatbikat anında herkesin “Güvendeyim” ya da “Yardım lazım” demesini sağlayan yoklama. Kimin nerede olduğunu tek ekranda gösterir." },
  { term: "Olasılık", text: "Bu eksik yüzünden bir şeyin olma ihtimali. 1 çok düşük, 5 neredeyse kesin. Uygulama önerilen değerle gelir; emin değilseniz değiştirmeyin." },
  { term: "Risk puanı", text: "Olasılık × şiddet. 15 ve üstü kritik (7 gün içinde), 10–14 yüksek (30 gün), 5–9 orta (90 gün), altı düşük." },
  { term: "Risk zinciri", text: "Tek başına idare edilebilen eksiklerin bir araya gelince büyük tehlike oluşturması. Örneğin kilitli çıkış ile yanmayan acil ışık aynı koridorda." },
  { term: "Şiddet (ağırlık)", text: "Olursa ne kadar kötü olur. 1 hafif, 5 can kaybı riski." },
  { term: "Tahliye", text: "Tehlike anında binadaki herkesin düzenli şekilde dışarı ve toplanma alanına çıkarılması." },
  { term: "Tatbikat", text: "Olay olmuş gibi yapılan prova. Planın gerçekten işleyip işlemediğini gösterir. Yılda en az bir kez yapılmalı." },
  { term: "Toplanma alanı", text: "Tahliyeden sonra herkesin buluştuğu, binadan uzak, açık ve güvenli yer. Orada yoklama yapılır." },
  { term: "Yapısal olmayan risk", text: "Binanın taşıyıcı sistemi dışındaki tehlikeler: devrilen dolap, düşen asma tavan, kırılan cam. Depremde yaralanmaların önemli kısmı bunlardan olur ve çoğu ucuza düzelir." },
];

export default function RehberPage() {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const k = q.trim().toLocaleLowerCase("tr");
    return k ? SOZLUK.filter((x) => (x.term + " " + x.text).toLocaleLowerCase("tr").includes(k)) : SOZLUK;
  }, [q]);

  return (
    <Shell active="rehber">
      {(m) => (
        <article className={s.page}>
          <header className={s.head}>
            <span className="label">Rehber</span>
            <h1>Hiç bilmeyen biri için</h1>
            <p>Uzman olmanız gerekmiyor. Bu sayfa, uygulamanın nasıl çalıştığını, acil durum hazırlığının temel işlerini ve geçen kelimelerin anlamını sade dille anlatır.</p>
            <nav className={s.toc} aria-label="Bu sayfada">
              <a href="#nasil">Uygulama nasıl çalışır?</a>
              <a href="#tatbikat">İlk tatbikat</a>
              <a href="#plan">Acil durum planı nedir?</a>
              <a href="#toplanma">Toplanma alanı</a>
              <a href="#canta">Afet çantası</a>
              <a href="#sozluk">Sözlük</a>
            </nav>
          </header>

          <section id="nasil" className={s.sec}>
            <h2>Uygulama nasıl çalışır? Dört adım.</h2>
            <ol className={s.four}>
              <li><b>Tara</b><span>Telefonla binayı gezin, her soruda gördüğünüzü seçin. Eksik gördüğünüz yerin fotoğrafını çekin.</span></li>
              <li><b>Düzelt</b><span>Eksikler “bulgu” olur. Her birine sorumlu ve tarih verin. Önce kritik olanlar ve risk zincirleri.</span></li>
              <li><b>Kanıtla</b><span>Düzelten kişi fotoğrafla kapatır. Kritik işleri başka biri onaylar.</span></li>
              <li><b>Prova et</b><span>Yılda en az bir tatbikat yapın, Nabız ile yoklamayı deneyin. Sonra her yıl taramayı tekrarlayın.</span></li>
            </ol>
            <p className={s.note}>Nereden başlayacağınızı bilmiyorsanız <Link href="/panel">Genel bakış</Link> sayfasındaki “Şimdi ne yapmalıyım?” kartı size sıradaki adımı söyler.</p>
          </section>

          <section id="tatbikat" className={s.sec}>
            <h2>İlk tatbikat: adım adım</h2>
            {m.segment === "ev" ? <EvTatbikat /> : <KurumTatbikat segment={m.segment} />}
          </section>

          <section id="plan" className={s.sec}>
            <h2>Acil durum planı nedir, içinde ne olmalı?</h2>
            <p>Olay anında kimse kâğıda bakmaz; plan, olaydan <b>önce</b> herkesin görevini ve yolunu bilmesi için yazılır. Uzun olması gerekmez. Şu sorulara cevap vermesi yeter:</p>
            <ul className={s.checks}>
              <li><b>Ne olabilir?</b> Yerinize göre: deprem, yangın, sel, gaz kaçağı, elektrik kesintisi, izinsiz giriş.</li>
              <li><b>Kim ne yapar?</b> Alarmı kim verir, kim söndürmeye çalışır, kim katları kontrol eder, kim ilk yardım yapar, kim yetkililerle konuşur. Her görevin bir yedeği olsun.</li>
              <li><b>Nereden çıkılır?</b> Her katın kaçış yolu ve krokisi.</li>
              <li><b>Nerede toplanılır?</b> Toplanma alanı ve yedeği.</li>
              <li><b>Kim sayılır?</b> Yoklama nasıl yapılır (Nabız ya da liste). Ziyaretçiler de dahil.</li>
              <li><b>Özel gereksinimli kişiler</b> kimle, hangi yoldan çıkar?</li>
              <li><b>Kime haber verilir?</b> 112, yöneticiler, aileler. Telefonlar çalışmazsa ne yapılır?</li>
              <li><b>Ne zaman prova edilir?</b> Tatbikat tarihi.</li>
            </ul>
            {m.segment !== "ev" && (
              <p className={s.note}>İşyerlerinde yazılı acil durum planı ve destek elemanları kanunen zorunludur (İşyerlerinde Acil Durumlar Hakkında Yönetmelik). Plan yılda bir ya da bina, faaliyet veya kişiler değiştiğinde güncellenir. Saha taramasındaki “Acil durum planı ve tatbikat” ile “Acil durum haberleşmesi” alanlarındaki cevaplarınız, planınızın eksiklerini zaten gösterir.</p>
            )}
          </section>

          <section id="toplanma" className={s.sec}>
            <h2>Toplanma alanı nasıl seçilir?</h2>
            <ul className={s.checks}>
              <li>Açık bir alan olsun: binadan, yüksek duvarlardan, camlardan, elektrik direklerinden ve ağaçlardan uzak.</li>
              <li>Araç yolunun ve itfaiye, ambulans girişinin önünü kesmesin.</li>
              <li>Herkes sığsın; tekerlekli sandalyeyle de ulaşılabilsin.</li>
              <li>Tabelası olsun, herkes yerini bilsin. Bir de <b>yedek</b> alan belirleyin (ilki kullanılamazsa).</li>
              <li>Mahallenizdeki resmî afet toplanma alanını e-Devlet'teki “Afet ve Acil Durum Toplanma Alanı Sorgulama” ile öğrenebilirsiniz.</li>
            </ul>
          </section>

          <section id="canta" className={s.sec}>
            <h2>Afet çantasında ne olmalı?</h2>
            <p>Amaç, yardım gelene kadar ilk 72 saati idare etmek. Her kişi için küçük bir çanta, kolay alınacak bir yerde:</p>
            <ul className={`${s.checks} ${s.cols}`}>
              <li>Su ve uzun ömürlü yiyecek</li>
              <li>El feneri ve yedek pil</li>
              <li>Düdük</li>
              <li>İlk yardım malzemesi</li>
              <li>Düzenli kullanılan ilaçlar</li>
              <li>Önemli belgelerin fotokopileri</li>
              <li>Bir miktar nakit</li>
              <li>Şarj aleti ve dolu powerbank</li>
              <li>Battaniye ya da yağmurluk</li>
              <li>Hijyen malzemesi</li>
              <li>Yedek gözlük</li>
              <li>Önemli telefonların yazılı listesi</li>
            </ul>
            <p className={s.note}>Yılda bir kez açıp tarihleri kontrol edin. Saha taramasında “Deprem ve afet” alanı bunu sorar.</p>
          </section>

          <section id="sozluk" className={s.sec}>
            <h2>Sözlük</h2>
            <input className={s.search} type="search" placeholder="Kelime ara (ör. tahliye)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Sözlükte ara" />
            <dl className={s.dict}>
              {list.map((x) => (
                <div key={x.term}>
                  <dt>{x.term}</dt>
                  <dd>{x.text}</dd>
                </div>
              ))}
            </dl>
            {list.length === 0 && <p className="muted">Bu kelime sözlükte yok. Risk bildir ekranından bize yazabilirsiniz.</p>}
          </section>

          <p className={s.note}>Bu rehber genel bilgilendirmedir; bir uzmanın yerinize özel değerlendirmesinin yerini tutmaz. Acil bir tehlike görürseniz önce 112'yi arayın.</p>
        </article>
      )}
    </Shell>
  );
}

function KurumTatbikat({ segment }: { segment: SegmentId }) {
  const okul = segment === "okul";
  return (
    <>
      <p>İlk tatbikat mükemmel olmak zorunda değil; amacı aksayan yeri bulmak. Yaklaşık bir saat ayırın.</p>
      <ol className={s.steps}>
        <li><b>Senaryo ve tarih seçin.</b> İlki için deprem ya da yangın. İlk seferde herkese önceden haber verin; ileride habersiz yapabilirsiniz.</li>
        <li><b>Görevlileri belirleyin.</b> Kim alarm verecek, kim her katı ve tuvaletleri boşaldı diye kontrol edecek, kim toplanma alanında sayacak, kim süre tutacak.</li>
        <li><b>Bir gün önce yolu yürüyün.</b> Çıkışlar açık mı, acil ışıklar yanıyor mu, toplanma alanı boş mu?</li>
        <li><b>Özel gereksinimli kişileri unutmayın.</b> Her birine bir yardımcı atayın ve hangi yoldan çıkacaklarını konuşun.</li>
        <li><b>Alarmla başlatın.</b> Deprem senaryosunda önce herkes 1 dakika çök-kapan-tutun yapar, sonra tahliye başlar. Yangında hemen çıkılır.</li>
        <li><b>Çıkış kuralları:</b> asansör kullanılmaz, koşulmaz, itilmez, eşya için geri dönülmez.{okul ? " Öğretmen sınıf listesini yanına alır, sınıfı en son o çıkar." : ""}</li>
        <li><b>Toplanma alanında yoklama yapın.</b> Nabız ile herkes “Güvendeyim” desin{okul ? " ya da öğretmen sınıf yoklamasını girsin" : ""}. Ziyaretçileri de sayın.</li>
        <li><b>Süreyi not edin:</b> alarmdan son kişinin sayılmasına kadar.</li>
        <li><b>Hemen 10 dakikalık değerlendirme yapın:</b> nerede sıkışıldı, kim alarmı duymadı, hangi kapı açılmadı?</li>
        <li><b>Aksayanları kaydedin.</b> Her aksaklığı “Risk bildir” ile girin, sonra Genel bakış'ta “Tatbikat kaydet” deyin.</li>
      </ol>
    </>
  );
}

function EvTatbikat() {
  return (
    <>
      <p>15 dakika yeter. Bütün aile evdeyken yapın; çocuklar için oyun gibi anlatın.</p>
      <ol className={s.steps}>
        <li><b>Güvenli noktaları gösterin.</b> Her odada: sağlam bir masanın yanı ya da iç duvar dibi. Pencereden, camdan ve devrilebilecek eşyadan uzak.</li>
        <li><b>“Deprem!” deyin.</b> Herkes en yakın güvenli noktada 1 dakika çök-kapan-tutun yapsın.</li>
        <li><b>Sarsıntı bitti sayın.</b> Doğal gaz vanasını ve elektrik sigortasını kimin, nasıl kapatacağını gösterin.</li>
        <li><b>Afet çantalarını alın</b> ve merdivenden inin. Asansör yok.</li>
        <li><b>Dışarıdaki buluşma yerine yürüyün.</b> Bir de ikinci buluşma yeri belirleyin (eve ulaşılamazsa, ör. okul ya da bir akraba).</li>
        <li><b>İl dışındaki irtibat kişisini</b> herkes bilsin. Şehir içi hatlar kilitlenince uzaktaki biri haber merkezi olur.</li>
        <li><b>Çocuklara öğretin:</b> 112'yi aramak ve ev adresini söylemek.</li>
        <li><b>Bitince Nabız'ı deneyin</b> ve Genel bakış'ta “Tatbikat kaydet” deyin.</li>
      </ol>
    </>
  );
}
