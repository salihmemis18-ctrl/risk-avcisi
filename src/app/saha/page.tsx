"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AREA_BY_ID, areaName, itemsFor } from "@/core/checklist";
import { LEVEL_LABEL, riskLevel } from "@/core/scoring";
import type { Answer, AnswerStatus, Scale } from "@/core/types";
import { getRepo } from "@/data";
import { useSiteData } from "@/components/useSiteData";
import { shrinkPhoto } from "@/components/photo";
import { HAZARD_LABEL, LEVEL_TR, pgaClass } from "@/core/hazards";
import { useSelectedSite } from "@/components/session";
import { ROLE_LABEL } from "@/core/permissions";
import { allowed, useAuth } from "@/components/AuthProvider";
import { useGuard } from "@/components/Shell";
import { visibleSites } from "@/data/firebase-repo";
import styles from "./saha.module.css";
import { guideFor, LIKELIHOOD_TEXT, SEVERITY_TEXT } from "@/core/guide";
import { TERMS } from "@/core/terms";
import { defaultBuilding, zoneOptions } from "@/core/building";

const STATUSES: { id: AnswerStatus; label: string; key?: "ok" | "partial" | "bad"; fallback: string }[] = [
  { id: "uygun", label: "Uygun", key: "ok", fallback: "Her şey olması gerektiği gibi." },
  { id: "kismen", label: "Kısmen", key: "partial", fallback: "Var ama eksik ya da her zaman uygulanmıyor." },
  { id: "uygun_degil", label: "Uygun değil", key: "bad", fallback: "Yok ya da açık bir tehlike var." },
  { id: "kapsam_disi", label: "Bu madde burada geçerli değil", fallback: "Bu kurumda böyle bir şey yok ya da madde buraya uymuyor. Puana girmez." },
  { id: "kontrol_edilemedi", label: "Şu an kontrol edemedim", fallback: "Oda kilitli, belge yanında yok gibi. Nedenini yaz; madde açık kalır, sonra tekrar bakılır." },
];

const SCALE: Scale[] = [1, 2, 3, 4, 5];

function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const set = () => setOnline(navigator.onLine);
    set();
    window.addEventListener("online", set);
    window.addEventListener("offline", set);
    return () => {
      window.removeEventListener("online", set);
      window.removeEventListener("offline", set);
    };
  }, []);
  return online;
}

export default function SahaPage() {
  const auth = useAuth();
  const m = useGuard();
  const [selected, setSelected] = useSelectedSite();
  const { data, error, setData, reload } = useSiteData(m?.orgId, selected, m ? visibleSites(m) : undefined);
  const online = useOnline();
  const items = useMemo(() => (data?.assessment ? itemsFor(data.assessment.segment) : []), [data?.assessment?.segment]);
  const [index, setIndex] = useState<number | null>(null);
  const openedFor = useRef<string | null>(null);

  // İlk açılışta ilk cevaplanmamış maddeye git.
  useEffect(() => {
    // İlk açılışta ve kampüs ya da tarama değişince ilk cevaplanmamış maddeye git.
    const key = data?.assessment ? `${data.site.id}:${data.assessment.id}` : null;
    if (!data?.assessment || !key || openedFor.current === key) return;
    openedFor.current = key;
    const answers = data.assessment.answers;
    const first = items.findIndex((i) => !answers[i.id] || answers[i.id].status === "kontrol_edilemedi");
    setIndex(first === -1 ? 0 : first);
  }, [data, items]);

  const item = index === null ? undefined : items[index];
  const saved = item && data?.assessment ? data.assessment.answers[item.id] : undefined;

  const [status, setStatus] = useState<AnswerStatus | null>(null);
  const [likelihood, setLikelihood] = useState<Scale>(3);
  const [severity, setSeverity] = useState<Scale>(3);
  const [note, setNote] = useState("");
  const [zone, setZone] = useState("");
  const [photo, setPhoto] = useState<string | undefined>();

  // Madde değişince taslağı kayıtlı cevaptan ya da varsayılandan doldur.
  useEffect(() => {
    if (!item) return;
    setStatus(saved?.status ?? null);
    setLikelihood(saved?.likelihood ?? item.defaultLikelihood);
    setSeverity(saved?.severity ?? item.defaultSeverity);
    setNote(saved?.note ?? "");
    setZone(saved?.zone ?? "");
    setPhoto(saved?.photo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id]);

  if (error) return <main className={styles.screen}><p>{error}</p></main>;
  if (!m) return <main className={styles.screen}><p className="muted">Yükleniyor…</p></main>;
  if (!allowed(m, "saha.answer"))
    return (
      <main className={styles.screen}>
        <span className="label">Saha taraması</span>
        <h1 style={{ fontSize: 26 }}>Bu ekran değerlendirici içindir.</h1>
        <p className="muted">Şu anki rolün: {ROLE_LABEL[m.role]}.{auth.demo ? " Demoda rolü değiştirerek deneyebilirsin." : ""}</p>
        {auth.demo && <button type="button" className="btn btn-ink" onClick={() => auth.setDemoRole("assessor")}>Değerlendirici olarak devam et</button>}
        <Link href="/panel">Panele dön</Link>
      </main>
    );
  if (data && !data.assessment)
    return (
      <main className={styles.screen}>
        <span className="label">{data.site.name} · Saha taraması</span>
        <h1 style={{ fontSize: 26 }}>Bu {TERMS[m.segment].site} için henüz tarama yok.</h1>
        <button
          type="button"
          className="btn btn-signal"
          onClick={async () => {
            const org = await getRepo().getOrg(m.orgId);
            await getRepo().createAssessment({ orgId: m.orgId, siteId: data.site.id }, org?.segment ?? "okul", m.uid);
            await reload();
          }}
        >
          Taramayı başlat
        </button>
      </main>
    );
  if (!data || !data.assessment || !item || index === null) return <main className={styles.screen}><p className="muted">Yükleniyor…</p></main>;

  const assessment = data.assessment;
  const area = AREA_BY_ID[item.area];
  const inArea = items.filter((i) => i.area === item.area);
  const posInArea = inArea.findIndex((i) => i.id === item.id) + 1;
  const answeredCount = items.filter((i) => assessment.answers[i.id] && assessment.answers[i.id].status !== "kontrol_edilemedi").length;
  const unchecked = status === "kontrol_edilemedi";
  const guide = guideFor(item.id, m.segment);
  const needsRisk = status === "uygun_degil" || status === "kismen";
  const effL = status === "kismen" ? (Math.max(1, likelihood - 1) as Scale) : likelihood;
  const score = effL * severity;
  const risk = riskLevel(score);

  async function saveAndNext() {
    if (!data || !assessment || !item || !status || !m) return;
    const answer: Answer = {
      itemId: item.id,
      status,
      ...(needsRisk ? { likelihood, severity } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
      ...(needsRisk && zone.trim() ? { zone: zone.trim().slice(0, 60) } : {}),
      ...(photo ? { photo } : {}),
      answeredAt: new Date().toISOString(),
      answeredBy: m.uid,
    };
    // Önce ekranda güncelle, sonra kaydet: sahada bekletmeyiz.
    setData({ ...data, assessment: { ...assessment, answers: { ...assessment.answers, [item.id]: answer } } });
    await getRepo().saveAnswer(assessment, answer);
    if (index !== null && index < items.length - 1) setIndex(index + 1);
  }

  return (
    <main className={styles.screen}>
      <header className={styles.head}>
        <div className={styles.topline}>
          {data.sites.length > 1 ? (
            <select
              className={`label ${styles.sitePick}`}
              value={data.site.id}
              aria-label={TERMS[m.segment].Site}
              onChange={(e) => {
                setIndex(null);
                setSelected(e.target.value);
              }}
            >
              {data.sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          ) : (
            <span className="label">{data.site.name} · Saha taraması</span>
          )}
          <Link href="/panel" className="label">Panel →</Link>
        </div>
        <div className={styles.areaLine}>
          <label className={styles.areaPick}>
            <span className="sr">Alan seç</span>
            <select
              value={item.area}
              onChange={(e) => setIndex(items.findIndex((i) => i.area === e.target.value))}
            >
              {Array.from(new Set(items.map((i) => i.area))).map((id) => (
                <option key={id} value={id}>
                  {String(AREA_BY_ID[id].no).padStart(2, "0")} {areaName(id, m.segment)}
                </option>
              ))}
            </select>
          </label>
          <span className="m">{posInArea}/{inArea.length}</span>
        </div>
        <div className="bar" aria-label={`${answeredCount} / ${items.length} madde`}>
          <div style={{ width: `${(answeredCount / items.length) * 100}%` }} />
        </div>
        <span className="label">{answeredCount} / {items.length} madde · {areaName(item.area, m.segment)}</span>
      </header>

      <Intro />

      <section className={styles.question}>
        <h1>{item.question}</h1>
        {guide && (
          <div className={styles.look}>
            <span className="label">Neye bakacaksın?</span>
            <p>{guide.look}</p>
          </div>
        )}
        <HazardHint itemId={item.id} hz={data.site.hazards} />
        <label className={styles.photo}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="Madde fotoğrafı" />
          ) : (
            <span>+ Fotoğraf çek ya da seç</span>
          )}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                setPhoto(await shrinkPhoto(f, 800, 0.7));
              } catch {
                /* fotoğraf okunamadıysa sessizce geç */
              }
              e.target.value = "";
            }}
          />
        </label>
        {photo && (
          <button type="button" className="btn btn-sm" onClick={() => setPhoto(undefined)} style={{ alignSelf: "flex-start" }}>
            Fotoğrafı kaldır
          </button>
        )}
      </section>

      <div role="radiogroup" aria-label="Gördüğün durum hangisine uyuyor?" className={styles.choices}>
        <span className="label">Gördüğün durum hangisine uyuyor?</span>
        {STATUSES.map((s) => (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={status === s.id}
            className={`${styles.choice} ${styles[s.id]}`}
            onClick={() => setStatus(s.id)}
          >
            <b>{s.label}</b>
            <span>{(s.key && guide?.[s.key]) || s.fallback}</span>
          </button>
        ))}
        <span className="muted" style={{ fontSize: 12 }}>Dayanak: {item.basis}</span>
      </div>

      {needsRisk && (
        <section className={styles.risk}>
          <p className={styles.riskIntro}>
            Bu maddeye göre önerilen değerler seçili. Gördüğün duruma göre değiştirebilirsin.
          </p>
          <Stepper label="Ne kadar olası?" value={likelihood} onChange={setLikelihood} text={LIKELIHOOD_TEXT} />
          <Stepper label="Olursa ne kadar ağır?" value={severity} onChange={setSeverity} text={SEVERITY_TEXT} />
          <div className={styles.riskResult}>
            <span className="m">{effL} × {severity} = {score}</span>
            <span className={`m ${risk.level === "kritik" || risk.level === "yuksek" ? "signal" : ""}`}>
              {LEVEL_LABEL[risk.level].toLocaleUpperCase("tr")}{risk.dueDays ? ` · ${risk.dueDays} GÜN` : ""}
            </span>
          </div>
          <label className="label" htmlFor="yer">Nerede? (blok, kat, oda)</label>
          <input
            id="yer"
            className={styles.note}
            list="yerler"
            placeholder="Ör. B blok 2. kat · bina genelindeyse boş bırak"
            value={zone}
            onChange={(e) => setZone(e.target.value)}
            maxLength={60}
          />
          <datalist id="yerler">
            {[...new Set([...zoneOptions(data.site.building ?? defaultBuilding(m.segment)), ...Object.values(assessment.answers).map((a) => a.zone).filter((z): z is string => !!z)])].map((z) => <option key={z} value={z} />)}
          </datalist>
          <p className={styles.riskIntro} style={{ marginTop: -4 }}>Aynı yerdeki eksikleri SİPER birlikte okur: kilitli çıkış ile yanmayan acil aydınlatma aynı koridordaysa tehlike büyür.</p>
          <textarea
            className={styles.note}
            placeholder="Not: ne gördün? (ör. dolap duvara bağlı değil)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
          />
        </section>
      )}

      {unchecked && (
        <section className={styles.risk}>
          <label className="label" htmlFor="neden">Neden kontrol edemedin? (zorunlu)</label>
          <textarea
            id="neden"
            className={styles.note}
            placeholder="Ör. Kazan dairesi kilitliydi, anahtar teknik sorumluda."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
          />
          <p className={styles.riskIntro}>Bu madde bakılana kadar tarama tamamlanmış sayılmaz; raporda “kontrol edilemeyen maddeler” arasında görünür.</p>
        </section>
      )}

      <footer className={styles.foot}>
        <span className="label">
          {online ? "Çevrimiçi" : "Çevrimdışı"} · cevaplar cihazda tutulur{online ? "" : ", bağlantı gelince gönderilir"}
        </span>
        <div className={styles.nav}>
          <button type="button" className="btn" disabled={index === 0} onClick={() => setIndex(index - 1)}>Geri</button>
          <button type="button" className="btn btn-signal" disabled={!status || (unchecked && note.trim().length < 5)} onClick={saveAndNext}>
            {index === items.length - 1 ? "Kaydet" : "Kaydet ve sonraki"}
          </button>
        </div>
      </footer>
    </main>
  );
}

function Stepper({ label, value, onChange, text }: { label: string; value: Scale; onChange: (v: Scale) => void; text: string[] }) {
  return (
    <div className={styles.stepper} role="group" aria-label={label}>
      <div className={styles.stepperRow}>
        <span>{label}</span>
        <div>
          {SCALE.map((n) => (
            <button key={n} type="button" aria-pressed={value === n} onClick={() => onChange(n)} className="m" title={text[n]}>
              {n}
            </button>
          ))}
        </div>
      </div>
      <span className={styles.stepperText}>{value} · {text[value]}</span>
    </div>
  );
}

const INTRO_KEY = "ra.saha.intro.v1";

/** İlk kez giren değerlendiriciye üç adımda nasıl doldurulacağını anlatır. */
function Intro() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      setOpen(localStorage.getItem(INTRO_KEY) !== "1");
    } catch {
      setOpen(true);
    }
  }, []);
  if (!open) {
    return (
      <button type="button" className={styles.introLink} onClick={() => setOpen(true)}>
        Nasıl doldurulur?
      </button>
    );
  }
  return (
    <section className={styles.intro}>
      <b>Nasıl doldurulur?</b>
      <ol>
        <li>Soruyu oku, <em>Neye bakacaksın?</em> kutusundaki şeyi yerinde kontrol et.</li>
        <li>Gördüğüne en çok uyan cevabı seç. Her cevabın altında bu madde için ne anlama geldiği yazıyor.</li>
        <li>Sorun varsa fotoğraf çek ve kısa not yaz. Olasılık ve ağırlık önerilen değerle gelir, emin değilsen değiştirme.</li>
      </ol>
      <p>Emin olmadığın maddeyi “Geri” ile sonra tekrar açabilirsin. Uzman olmak zorunda değilsin; gördüğünü dürüstçe kaydetmen yeterli.</p>
      <button
        type="button"
        className="btn btn-sm"
        onClick={() => {
          try { localStorage.setItem(INTRO_KEY, "1"); } catch { /* yok say */ }
          setOpen(false);
        }}
      >
        Anladım
      </button>
    </section>
  );
}

/** İlgili maddede kampüsün konum tehlikesini hatırlatır (değerlendirici kararını verir). */
function HazardHint({ itemId, hz }: { itemId: string; hz?: import("@/core/types").SiteHazards }) {
  if (!hz) return null;
  const th = hz.thinkhazard?.levels ?? {};
  const parts: string[] = [];
  if ((itemId === "cevre.03" || itemId === "afet.05") && th.FL) parts.push(`${HAZARD_LABEL.FL}: ${LEVEL_TR[th.FL]}`);
  if (itemId === "cevre.03" && th.UF) parts.push(`${HAZARD_LABEL.UF}: ${LEVEL_TR[th.UF]}`);
  if (itemId === "cevre.03" && th.LS) parts.push(`${HAZARD_LABEL.LS}: ${LEVEL_TR[th.LS]}`);
  if ((itemId === "bina.01" || itemId === "bina.02" || itemId === "afet.01") && hz.pga475 !== undefined)
    parts.push(`Deprem (TDTH): ${pgaClass(hz.pga475).label}, ${hz.pga475.toFixed(2)} g`);
  if (itemId === "yangin.06" && th.WF) parts.push(`${HAZARD_LABEL.WF}: ${LEVEL_TR[th.WF]}`);
  if (parts.length === 0) return null;
  return <span className={styles.hint}>Konum bilgisi · {parts.join(" · ")}</span>;
}
