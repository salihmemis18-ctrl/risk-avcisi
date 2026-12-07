"use client";

// Kaydırdıkça telefon ekranı değişen anlatım bölümü.
// Solda adımlar akar, sağda telefon yapışık durur; görünen adım ekranı belirler.

import { useEffect, useRef, useState } from "react";
import s from "./phone.module.css";

const STEPS = [
  {
    kicker: "Önce",
    t: "Sahada tara",
    d: "Değerlendirici okulu madde madde gezer. Kilitli bir acil çıkış gördüğünde fotoğrafını çeker, olasılık ve şiddeti işaretler. Sistem bulguyu kritik sayar ve 7 gün süre verir.",
  },
  {
    kicker: "Sonra",
    t: "Kanıtla kapat",
    d: "Bulgu sorumlusuna düşer. Zincir sökülür, panik bar takılır, fotoğrafı yüklenir. Kanıt olmadan hiçbir bulgu kapanmaz; gecikenler kırmızıya döner.",
  },
  {
    kicker: "Deprem anında",
    t: "Nabız: kim nerede?",
    d: "Sarsıntı algılanınca herkesin telefonuna tek soru düşer: Durumun ne? Güvendeyim, yardım lazım, mahsur kaldım. İnternet yoksa SMS ile gider.",
  },
  {
    kicker: "Ve aile",
    t: "Veli okulu aramaz",
    d: "Sınıf yoklaması tamamlanınca veliye bildirim gider: Çocuğunuz güvende, şu kapıdan teslim alın. Hatlar acil durumlar için açık kalır.",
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
        <div className={`${s.screen} ${s.light} ${screen === 0 ? s.show : ""}`}><Saha /></div>
        <div className={`${s.screen} ${s.light} ${screen === 1 ? s.show : ""}`}><Eylem /></div>
        <div className={`${s.screen} ${s.dark} ${screen === 2 ? s.show : ""}`}><Nabiz /></div>
        <div className={`${s.screen} ${s.light} ${screen === 3 ? s.show : ""}`}><Veli /></div>
      </div>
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
      <div className={s.photo}>2. kat acil çıkış · fotoğraf</div>
      <div className={s.btns}>
        <span>Uygun</span><span>Kısmen</span><span className={s.sel}>Uygun değil</span><span>Kapsam dışı</span>
      </div>
      <div className={s.uiRow + " " + s.rule}><span className={s.mono}>4 × 5 = 20</span><span className={s.monoSig}>KRİTİK · 7 GÜN</span></div>
      <span className={s.cta}>Kaydet ve sonraki</span>
    </div>
  );
}

function Eylem() {
  return (
    <div className={s.ui}>
      <p className={s.uiLabel}>EYLEMLER · KAPANAN</p>
      <b className={s.uiTitle} style={{ fontSize: 17 }}>Bulguları kapat, kanıtını bırak.</b>
      <div className={s.find}>
        <span className={s.sq} /> <b>Kritik</b> <span className={s.mono}>20</span>
        <p>Acil çıkış kapıları kilitli ya da önleri kapalı</p>
        <div className={s.evi}>
          <div className={s.eviImg} />
          <p><span className={s.uiLabel}>KANIT · KAMPÜS MÜDÜRÜ</span><br />Zincir söküldü, panik bar takıldı.</p>
        </div>
        <span className={s.ok}>Kapandı · 5 gün önce</span>
      </div>
      <div className={s.find}>
        <span className={s.sqo} /> <b>Yüksek</b> <span className={s.mono}>12</span>
        <p>Afet sonrası yoklama yöntemi belirsiz</p>
        <span className={s.mono}>Sorumlu: Müdür yrd. · 30 gün</span>
      </div>
    </div>
  );
}

function Nabiz() {
  return (
    <div className={s.ui}>
      <p className={s.uiLabelSig}>NABIZ · 10:42 · DEPREM 5,8</p>
      <b className={s.uiTitle} style={{ fontSize: 28, color: "#F4F2ED" }}>Durumun ne?</b>
      <span className={s.nb1}>Güvendeyim</span>
      <span className={s.nb2}>Yardım lazım</span>
      <span className={s.nb3}>Mahsur kaldım</span>
      <p className={s.dim}>Konumun yalnızca çemberine gider. İnternet yoksa SMS.</p>
      <div className={s.circle}>
        <div><span>Annem</span><span>Güvende · 10:43</span></div>
        <div><span>Eşim</span><span className={s.sigText}>Bekleniyor</span></div>
        <div><span>Can · okul</span><span>Sınıfı güvende</span></div>
      </div>
    </div>
  );
}

function Veli() {
  return (
    <div className={s.ui}>
      <p className={s.uiLabel}>DENİZ KOLEJİ · 10:44</p>
      <span className={s.green} />
      <b className={s.uiTitle} style={{ fontSize: 30, lineHeight: 1 }}>Can güvende.</b>
      <p className={s.small}>3-B toplanma alanında, öğretmeni yanında. Yoklama <span className={s.mono}>24/24</span>.</p>
      <div className={s.rule2}>
        <b>Teslim almak için</b>
        <p className={s.small}>Kapı B&apos;ye kimliğinizle gelin.</p>
        <p className={s.sigSmall}>Lütfen okulu aramayın.</p>
      </div>
      <div className={s.tl}>
        <div><span className={s.mono}>10:42</span>Tahliye başladı</div>
        <div><span className={s.mono}>10:44</span>3-B yoklaması tamam</div>
        <div><span className={s.mono}>10:47</span>Okul tahliye edildi</div>
      </div>
    </div>
  );
}
