"use client";

// Kaydırdıkça telefon ekranı değişen anlatım bölümü.
// Solda adımlar akar, sağda telefon yapışık durur; görünen adım ekranı belirler.

import { useEffect, useRef, useState } from "react";
import s from "./phone.module.css";

const STEPS = [
  {
    kicker: "Önce",
    t: "Sahada tara",
    d: "Değerlendirici okulu alan alan gezer; ekranda her seferinde tek soru vardır. Kilitli bir acil çıkış gördüğünde fotoğrafını çeker, yerini yazar. Sistem bulguyu kritik sayar ve 7 gün süre verir.",
  },
  {
    kicker: "Sonra",
    t: "Kanıtla kapat",
    d: "Bulgu sorumlusuna düşer; SİPER bunun tahliye zincirini kopardığını gösterir. Zincir sökülür, panik bar takılır, fotoğrafı yüklenir. Kanıt olmadan hiçbir bulgu kapanmaz.",
  },
  {
    kicker: "Deprem anında",
    t: "Nabız: kim nerede?",
    d: "Yönetici Nabız'ı başlatır, herkes tek soruya cevap verir: Durumun ne? Güvendeyim, yardım lazım, mahsur kaldım. Yönetici önce yardım bekleyeni ve haber alınamayanı görür.",
  },
  {
    kicker: "Ve aile",
    t: "Veli okulu aramaz",
    d: "Öğretmen sınıf yoklamasını girer, veli çocuğunun sınıfının durumunu ve teslim noktasını ekranında görür. Hatlar acil durumlar için açık kalır.",
  },
];

export default function PhoneStory() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className={s.story}>
      <div className={s.head}>
        <p className={s.eyebrow}>Nasıl çalışır</p>
        <h2>Bir okulun bir yılı,<br />dört ekranda.</h2>
      </div>
      <div className={s.cols}>
        <div className={s.steps}>
          {STEPS.map((st, i) => (
            <div
              key={st.t}
              ref={(el) => {
                refs.current[i] = el;
              }}
              data-i={i}
              className={`${s.step} ${active === i ? s.on : ""}`}
            >
              <span className={s.bigNum}>{i + 1}</span>
              <p className={s.stepKicker}>{st.kicker}</p>
              <h3>{st.t}</h3>
              <p>{st.d}</p>
              <div className={s.inlinePhone} aria-hidden="true">
                <Phone screen={i} />
              </div>
            </div>
          ))}
        </div>
        <div className={s.stick} aria-hidden="true">
          <Phone screen={active} />
          <div className={s.dots}>
            {STEPS.map((_, i) => <span key={i} className={active === i ? s.dotOn : ""} />)}
          </div>
        </div>
      </div>
    </div>
  );
}

function Phone({ screen }: { screen: number }) {
  return (
    <div className={s.phone}>
      <div className={s.notch} />
      <div className={s.screens}>
        <div className={`${s.screen} ${screen === 0 ? s.show : ""}`}><Saha /></div>
        <div className={`${s.screen} ${screen === 1 ? s.show : ""}`}><Eylem /></div>
        <div className={`${s.screen} ${screen === 2 ? s.show : ""}`}><Nabiz /></div>
        <div className={`${s.screen} ${screen === 3 ? s.show : ""}`}><Veli /></div>
      </div>
    </div>
  );
}

function TopBar() {
  return (
    <div className={s.top}>
      <b>risk avcısı<i>.</i></b>
      <span className={s.av}>A</span>
    </div>
  );
}

function Tabs({ on }: { on: number }) {
  const t = ["Panel", "Eylemler", "Nabız", "Hesap"];
  return (
    <div className={s.tabs}>
      {t.map((x, i) => (
        <span key={x} className={i === on ? s.tabOn : ""}>
          <em />
          {x}
        </span>
      ))}
    </div>
  );
}

function Saha() {
  return (
    <div className={s.ui}>
      <p className={s.uiLabel}>KADIKÖY KAMPÜSÜ · SAHA</p>
      <div className={s.uiRow}><b className={s.uiTitle}>04 Yangın</b><span className={s.mono}>4/6</span></div>
      <div className={s.bar}><i style={{ width: "58%" }} /></div>
      <b className={s.uiQ}>Acil çıkış kapıları kilitsiz ve önleri açık mı?</b>
      <div className={s.photo}><span>Kanıt · 2. kat acil çıkış</span></div>
      <div className={s.btns}>
        <span>Uygun</span><span>Kısmen</span><span className={s.sel}>Uygun değil</span><span>Şu an bakamıyorum</span>
      </div>
      <div className={s.card}>
        <div className={s.uiRow}><span className={s.mono}>4 × 5 = 20</span><span className={s.monoSig}>KRİTİK · 7 GÜN</span></div>
      </div>
      <span className={s.cta}>Kaydet ve sonraki</span>
    </div>
  );
}

function Eylem() {
  return (
    <div className={s.uiApp}>
      <TopBar />
      <div className={s.body}>
        <p className={s.eyebrow2}>EYLEMLER</p>
        <b className={s.uiTitle}>Bulguları kapat, kanıtını bırak.</b>
        <div className={s.filters}><span className={s.fOn}>Açık 3</span><span>Geciken 0</span><span>Kapanan 1</span></div>
        <div className={s.find}>
          <div className={s.uiRow}><span><span className={s.sq} /> Kritik</span><span className={s.ok}>Kapandı</span></div>
          <p>Acil çıkış kapıları kilitli ya da önleri kapalı</p>
          <div className={s.evi}>
            <div className={s.eviImg} />
            <p><span className={s.uiLabel}>KANIT · KAMPÜS MÜDÜRÜ</span><br />Zincir söküldü, panik bar takıldı.</p>
          </div>
        </div>
        <div className={s.find}>
          <div className={s.uiRow}><span><span className={s.sqo} /> Yüksek</span><span className={s.mono}>30 gün</span></div>
          <p>Afet sonrası yoklama yöntemi belirsiz</p>
          <div className={s.pills}><span>Sorumlu ata</span><span>Başladık</span><span className={s.pillInk}>Kanıtla kapat</span></div>
        </div>
      </div>
      <Tabs on={1} />
    </div>
  );
}

function Nabiz() {
  return (
    <div className={s.uiApp}>
      <TopBar />
      <div className={s.body}>
        <div className={s.alert}><span className={s.dot} /><div><span className={s.uiLabel} style={{ color: "#ff8a5b" }}>TATBİKAT · 10:42</span><b>Deprem tatbikatı</b></div></div>
        <b className={s.uiTitle} style={{ fontSize: 24 }}>Durumun ne?</b>
        <span className={s.nb1}>Güvendeyim</span>
        <span className={s.nb2}>Yardım lazım</span>
        <span className={s.nb3}>Mahsur kaldım</span>
        <div className={s.stats}>
          <div><span>Güvende</span><b className={s.okText}>812</b></div>
          <div><span>Yardım</span><b className={s.sigText}>3</b></div>
          <div><span>Bekleniyor</span><b>41</b></div>
        </div>
      </div>
      <Tabs on={2} />
    </div>
  );
}

function Veli() {
  return (
    <div className={s.uiApp}>
      <TopBar />
      <div className={s.body}>
        <div className={s.alert}><span className={s.dot} /><div><span className={s.uiLabel} style={{ color: "#ff8a5b" }}>DEPREM · 10:42</span><b>Deniz Koleji</b></div></div>
        <div className={s.gCard}>
          <span className={s.green} />
          <p className={s.uiLabel}>KADIKÖY · 3-B · 10:44</p>
          <b className={s.uiTitle} style={{ fontSize: 26, lineHeight: 1.02 }}>3-B sınıfı güvende.</b>
          <p className={s.small}>Yoklama <span className={s.mono}>24/24</span> · Öğretmen: Elif Hoca</p>
          <p className={s.small} style={{ borderTop: "1px solid #2c2c2c", paddingTop: 8 }}>Teslim noktası: <b>Kapı B</b>. Kimliğinizle gelin.</p>
          <p className={s.sigSmall}>Lütfen okulu aramayın.</p>
        </div>
      </div>
      <Tabs on={2} />
    </div>
  );
}
