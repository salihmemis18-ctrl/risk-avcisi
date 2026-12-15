"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AREA_BY_ID, areaNo, areaName, areasFor, itemsFor } from "@/core/checklist";
import { LEVEL_LABEL, riskLevel } from "@/core/scoring";
import type { Answer, AnswerStatus, AreaId, Scale } from "@/core/types";
import { getRepo } from "@/data";
import { useSiteData } from "@/components/useSiteData";
import { shrinkPhoto } from "@/components/photo";
import { HAZARD_LABEL, LEVEL_TR, pgaClass } from "@/core/hazards";
import { useSelectedSite } from "@/components/session";
import { allowed, useAuth } from "@/components/AuthProvider";
import { useGuard } from "@/components/Shell";
import { visibleSites } from "@/data/firebase-repo";
import styles from "./saha.module.css";
import { guideFor, LIKELIHOOD_TEXT, SEVERITY_TEXT } from "@/core/guide";
import { TERMS, roleLabel } from "@/core/terms";
import { DEMO_ROLES_FOR } from "@/components/session";
import { defaultBuilding, zoneOptions } from "@/core/building";
import { PhotoCheck } from "@/components/SiperAI";

/** Ana üç cevap: büyük düğmeler. */
const MAIN: { id: AnswerStatus; label: string; icon: string; key: "ok" | "partial" | "bad"; fallback: string }[] = [
  { id: "uygun", label: "Uygun", icon: "✓", key: "ok", fallback: "Her şey olması gerektiği gibi." },
  { id: "kismen", label: "Kısmen", icon: "◐", key: "partial", fallback: "Var ama eksik ya da her zaman uygulanmıyor." },
  { id: "uygun_degil", label: "Uygun değil", icon: "✕", key: "bad", fallback: "Yok ya da açık bir tehlike var." },
];

const STATUS_SHORT: Record<AnswerStatus, string> = {
  uygun: "Uygun",
  kismen: "Kısmen",
  uygun_degil: "Uygun değil",
  kapsam_disi: "Geçerli değil",
  kontrol_edilemedi: "Bakılamadı",
};

const SCALE: Scale[] = [1, 2, 3, 4, 5];

/** Yeri olan alanlar: bu alanlardaki eksik için "Nerede?" sorulur. Plan, siber, koruma gibi alanlar bina genelidir. */
const PLACE_AREAS = new Set<AreaId>(["bina", "erisim", "yangin", "afet", "teknik", "saglik"] as AreaId[]);

type View = { kind: "harita" } | { kind: "soru" } | { kind: "alanBitti"; area: AreaId } | { kind: "bitti" };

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

const isDone = (a?: Answer) => !!a && a.status !== "kontrol_edilemedi";
const isProblem = (a?: Answer) => a?.status === "kismen" || a?.status === "uygun_degil";

export default function SahaPage() {
  const auth = useAuth();
  const m = useGuard();
  const [selected, setSelected] = useSelectedSite();
  const { data, error, setData, reload } = useSiteData(m?.orgId, selected, m ? visibleSites(m) : undefined);
  const online = useOnline();
  const items = useMemo(() => (data?.assessment ? itemsFor(data.assessment.segment) : []), [data?.assessment?.segment]);
  const areas = useMemo(() => Array.from(new Set(items.map((i) => i.area))), [items]);
  const [index, setIndex] = useState(0);
  const [view, setView] = useState<View>({ kind: "harita" });
  const [toast, setToast] = useState<{ text: string; back: number } | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const item = items[index];
  const saved = item && data?.assessment ? data.assessment.answers[item.id] : undefined;

  const [status, setStatus] = useState<AnswerStatus | null>(null);
  const [likelihood, setLikelihood] = useState<Scale>(3);
  const [severity, setSeverity] = useState<Scale>(3);
  const [note, setNote] = useState("");
  const [zone, setZone] = useState("");
  const [photo, setPhoto] = useState<string | undefined>();
  const [tune, setTune] = useState(false);

  // Soru değişince taslağı kayıtlı cevaptan ya da önerilen değerlerden doldur.
  useEffect(() => {
    if (!item) return;
    setStatus(saved?.status ?? null);
    setLikelihood(saved?.likelihood ?? item.defaultLikelihood);
    setSeverity(saved?.severity ?? item.defaultSeverity);
    setNote(saved?.note ?? "");
    setZone(saved?.zone ?? "");
    setPhoto(saved?.photo);
    setTune(false);
    window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id, view.kind]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  if (error) return <main className={styles.screen}><p>{error}</p></main>;
  if (!m) return <main className={styles.screen}><p className="muted">Yükleniyor…</p></main>;
  if (!allowed(m, "saha.answer"))
    return (
      <main className={styles.screen}>
        <span className="label">Saha taraması</span>
        <h1 className={styles.bigTitle}>Taramayı {TERMS[m.segment].scanner} yapar.</h1>
        <p className="muted">Şu anki rolün: {roleLabel(m.role, m.segment)}. Bir eksik gördüysen “Risk bildir” ile haber verebilirsin.{auth.demo ? " Tanıtımda rolü değiştirerek deneyebilirsin." : ""}</p>
        {auth.demo && (
          <button type="button" className="btn btn-ink" onClick={() => auth.setDemoRole(DEMO_ROLES_FOR[m.segment].includes("assessor") ? "assessor" : "org_admin")}>
            {roleLabel(DEMO_ROLES_FOR[m.segment].includes("assessor") ? "assessor" : "org_admin", m.segment)} olarak devam et
          </button>
        )}
        <Link href="/panel">Genel bakışa dön</Link>
      </main>
    );
  if (data && !data.assessment)
    return (
      <main className={styles.screen}>
        <span className="label">{data.site.name} · Saha taraması</span>
        <h1 className={styles.bigTitle}>Bu {TERMS[m.segment].site} için henüz tarama yok.</h1>
        <p className="muted">Tarama, {m.segment === "ev" ? "evinizi" : "binanızı"} {areasFor(m.segment).length} alanda, {itemsFor(m.segment).length} soruyla gezdirir. Yaklaşık {Math.round(itemsFor(m.segment).length * 0.8 / 5) * 5}–{Math.round(itemsFor(m.segment).length * 1.1 / 5) * 5} dakika sürer; istediğiniz zaman bırakıp kaldığınız yerden devam edebilirsiniz.</p>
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
  if (!data || !data.assessment || !item) return <main className={styles.screen}><p className="muted">Yükleniyor…</p></main>;

  const assessment = data.assessment;
  const answers = assessment.answers;
  const answeredCount = items.filter((i) => isDone(answers[i.id])).length;
  const problemCount = items.filter((i) => isProblem(answers[i.id])).length;
  const uncheckedCount = items.filter((i) => answers[i.id]?.status === "kontrol_edilemedi").length;
  const firstOpen = items.findIndex((i) => !isDone(answers[i.id]));
  const pct = Math.round((answeredCount / items.length) * 100);

  function openAt(i: number) {
    setIndex(i);
    setView({ kind: "soru" });
  }
  function openArea(a: AreaId) {
    const inA = items.map((it, i) => ({ it, i })).filter((x) => x.it.area === a);
    const firstUn = inA.find((x) => !isDone(answers[x.it.id]));
    openAt((firstUn ?? inA[0]).i);
  }

  const siteSwitcher =
    data.sites.length > 1 ? (
      <select
        className={styles.sitePick}
        value={data.site.id}
        aria-label={TERMS[m.segment].Site}
        onChange={(e) => {
          setView({ kind: "harita" });
          setIndex(0);
          setSelected(e.target.value);
        }}
      >
        {data.sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    ) : (
      <span className="label">{data.site.name}</span>
    );

  // ---------------- HARİTA: 12 alan bir bakışta ----------------
  if (view.kind === "harita" || view.kind === "bitti") {
    const finished = firstOpen === -1;
    return (
      <main className={`${styles.screen} ${styles.wide}`}>
        <header className={styles.mapHead}>
          <div className={styles.topline}>
            {siteSwitcher}
            <Link href="/panel" className="label">Genel bakış →</Link>
          </div>
          <h1 className={styles.bigTitle}>{finished ? "Tarama tamamlandı" : "Saha taraması"}</h1>
          <div className={styles.progressRow}>
            <div className={styles.ring} style={{ ["--p" as string]: `${pct}` }} aria-hidden="true"><span className="m">%{pct}</span></div>
            <div className={styles.progressText}>
              <b>{answeredCount} / {items.length} soru cevaplandı</b>
              <span>
                {problemCount > 0 ? <><b className="signal">{problemCount} eksik</b> bulundu</> : "Henüz eksik bulunmadı"}
                {uncheckedCount > 0 && <> · {uncheckedCount} soruya bakılamadı</>}
              </span>
            </div>
          </div>
          {!finished ? (
            <button type="button" className={`btn btn-signal ${styles.cta}`} onClick={() => openAt(firstOpen)}>
              {answeredCount === 0 ? "Taramaya başla" : "Kaldığın yerden devam et"} →
              <small>{areaName(items[firstOpen].area, m.segment)} · {items[firstOpen].question}</small>
            </button>
          ) : (
            <div className={styles.doneBox}>
              <p>Bütün sorular cevaplandı. Bulunan {problemCount} eksik Eylemler&apos;e iş olarak düştü.</p>
              <div className={styles.row}>
                <Link href="/eylemler" className="btn btn-signal">Eksiklere sorumlu ata</Link>
                <Link href="/siper#tesis" className="btn">Dijital tesiste gör</Link>
                <Link href="/rapor" className="btn">Rapor</Link>
              </div>
            </div>
          )}
        </header>

        {answeredCount === 0 && <HowTo />}

        <section>
          <h2 className={styles.h2}>Alanlar <span className="muted">· istediğine dokun, sırayla gitmek zorunda değilsin</span></h2>
          <ul className={styles.areas}>
            {areas.map((a) => {
              const inA = items.filter((i) => i.area === a);
              const done = inA.filter((i) => isDone(answers[i.id])).length;
              const probs = inA.filter((i) => isProblem(answers[i.id])).length;
              const state = done === inA.length ? "tamam" : done > 0 ? "yarim" : "bos";
              return (
                <li key={a}>
                  <button type="button" className={`${styles.areaCard} ${styles[state]}`} onClick={() => openArea(a)}>
                    <span className={styles.areaNo}>{areaNo(a, m.segment)}</span>
                    <b>{areaName(a, m.segment)}</b>
                    <span className={styles.areaBar}><span style={{ width: `${(done / inA.length) * 100}%` }} /></span>
                    <span className={styles.areaMeta}>
                      {state === "tamam" ? "✓ Bitti" : state === "yarim" ? `${done}/${inA.length} soru` : `${inA.length} soru`}
                      {probs > 0 && <em> · {probs} eksik</em>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {uncheckedCount > 0 && (
          <section className={styles.uncheckedBox}>
            <b>Bakılamayan sorular</b>
            <ul>
              {items.map((it, i) => answers[it.id]?.status === "kontrol_edilemedi" && (
                <li key={it.id}>
                  <button type="button" onClick={() => openAt(i)}>{it.question}</button>
                  <span className="muted"> · {answers[it.id].note}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="label">{online ? "Çevrimiçi" : "Çevrimdışı"} · cevaplar cihazda tutulur{online ? "" : ", bağlantı gelince gönderilir"}</p>
      </main>
    );
  }

  // ---------------- ALAN BİTTİ ----------------
  if (view.kind === "alanBitti") {
    const inA = items.filter((i) => i.area === view.area);
    const probs = inA.filter((i) => isProblem(answers[i.id]));
    const nextArea = areas[areas.indexOf(view.area) + 1];
    const nextOpen = firstOpen;
    return (
      <main className={styles.screen}>
        <span className="label">{data.site.name}</span>
        <div className={styles.areaDone}>
          <span className={styles.bigCheck} aria-hidden="true">✓</span>
          <h1 className={styles.bigTitle}>{areaName(view.area, m.segment)} bitti</h1>
          <p>{inA.length} sorudan {probs.length === 0 ? "hiçbirinde eksik bulunmadı." : `${probs.length} tanesinde eksik bulundu:`}</p>
          {probs.length > 0 && (
            <ul className={styles.probList}>
              {probs.map((p) => <li key={p.id}><span className={answers[p.id].status === "uygun_degil" ? styles.dotBad : styles.dotPart} />{p.question}</li>)}
            </ul>
          )}
          <p className={styles.progressMini}>Toplam: {answeredCount}/{items.length} soru · %{pct}</p>
        </div>
        <div className={styles.footStack}>
          {nextOpen === -1 ? (
            <button type="button" className="btn btn-signal" onClick={() => setView({ kind: "bitti" })}>Taramayı bitir →</button>
          ) : nextArea && items.some((i) => i.area === nextArea && !isDone(answers[i.id])) ? (
            <button type="button" className="btn btn-signal" onClick={() => openArea(nextArea)}>Sonraki alan: {areaName(nextArea, m.segment)} →</button>
          ) : (
            <button type="button" className="btn btn-signal" onClick={() => openAt(nextOpen)}>Sıradaki cevaplanmamış soru →</button>
          )}
          <button type="button" className="btn" onClick={() => setView({ kind: "harita" })}>Alanlara dön</button>
        </div>
      </main>
    );
  }

  // ---------------- SORU ----------------
  const inArea = items.map((it, i) => ({ it, i })).filter((x) => x.it.area === item.area);
  const posInArea = inArea.findIndex((x) => x.it.id === item.id) + 1;
  const guide = guideFor(item.id, m.segment);
  const needsRisk = status === "uygun_degil" || status === "kismen";
  const unchecked = status === "kontrol_edilemedi";
  const effL = status === "kismen" ? (Math.max(1, likelihood - 1) as Scale) : likelihood;
  const score = effL * severity;
  const risk = riskLevel(score);
  const zones = [...new Set([...zoneOptions(data.site.building ?? defaultBuilding(m.segment)), ...Object.values(answers).map((a) => a.zone).filter((z): z is string => !!z)])];
  const placeful = PLACE_AREAS.has(item.area);
  const n = (k: number) => (placeful ? k : k - 1);
  const canSave = !!status && (!unchecked || note.trim().length >= 5);

  function showToast(text: string, back: number) {
    window.clearTimeout(toastTimer.current);
    setToast({ text, back });
    toastTimer.current = window.setTimeout(() => setToast(null), 3500);
  }

  async function save(st: AnswerStatus) {
    if (!data || !assessment || !item || !m) return;
    const problem = st === "uygun_degil" || st === "kismen";
    const answer: Answer = {
      itemId: item.id,
      status: st,
      ...(problem ? { likelihood, severity } : {}),
      ...((problem || st === "kontrol_edilemedi") && note.trim() ? { note: note.trim() } : {}),
      ...(problem && PLACE_AREAS.has(item.area) && zone.trim() ? { zone: zone.trim().slice(0, 60) } : {}),
      ...(photo ? { photo } : {}),
      answeredAt: new Date().toISOString(),
      answeredBy: m.uid,
    };
    const nextAnswers = { ...answers, [item.id]: answer };
    // Önce ekranda güncelle, sonra kaydet: sahada bekletmeyiz.
    setData({ ...data, assessment: { ...assessment, answers: nextAnswers } });
    void getRepo().saveAnswer(assessment, answer);
    showToast(`Kaydedildi: ${STATUS_SHORT[st]}`, index);
    // Sıradaki: bu alanda cevaplanmamış soru, yoksa alan bitti ekranı.
    const restInArea = inArea.filter((x) => x.it.id !== item.id && !isDone(nextAnswers[x.it.id]));
    const after = restInArea.find((x) => x.i > index) ?? restInArea[0];
    if (after) setIndex(after.i);
    else setView({ kind: "alanBitti", area: item.area });
  }

  return (
    <main className={styles.screen}>
      <header className={styles.qHead}>
        <div className={styles.topline}>
          <button type="button" className={styles.backLink} onClick={() => setView({ kind: "harita" })}>← Alanlar</button>
          <span className="label">%{pct} · {answeredCount}/{items.length}</span>
        </div>
        <div className={styles.areaTitle}>
          <span className={styles.areaNo}>{areaNo(item.area, m.segment)}</span>
          <b>{areaName(item.area, m.segment)}</b>
          <span className="m">Soru {posInArea}/{inArea.length}</span>
        </div>
        <nav className={styles.dots} aria-label="Bu alandaki sorular">
          {inArea.map((x, k) => {
            const a = answers[x.it.id];
            return (
              <button
                key={x.it.id}
                type="button"
                aria-label={`Soru ${k + 1}${a ? `: ${STATUS_SHORT[a.status]}` : ": cevaplanmadı"}`}
                aria-current={x.i === index ? "step" : undefined}
                className={`${styles.dot} ${a ? styles["d_" + a.status] : ""} ${x.i === index ? styles.dotNow : ""}`}
                onClick={() => setIndex(x.i)}
              >
                {k + 1}
              </button>
            );
          })}
        </nav>
      </header>

      <section className={styles.question}>
        <h1>{item.question}</h1>
        {guide && (
          <div className={styles.look}>
            <span className="label">Neye bakacaksın?</span>
            <p>{guide.look}</p>
          </div>
        )}
        <HazardHint itemId={item.id} hz={data.site.hazards} />
      </section>

      <div className={styles.photoRow}>
        <label className={`${styles.photo} ${photo ? styles.photoHas : ""}`}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="Bu sorunun fotoğrafı" />
          ) : (
            <span>📷 Fotoğraf çek ya da seç <small>(isteğe bağlı · eksik varsa önerilir)</small></span>
          )}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try { setPhoto(await shrinkPhoto(f, 800, 0.7)); } catch { /* okunamadıysa geç */ }
              e.target.value = "";
            }}
          />
        </label>
        {photo && <button type="button" className={styles.textBtn} onClick={() => setPhoto(undefined)}>Fotoğrafı kaldır</button>}
        {photo && (
          <PhotoCheck
            photo={photo}
            question={item.question}
            look={guide?.look ?? ""}
            onApply={(v) => {
              if (v.durum === "belirsiz") return;
              if (v.not) setNote(v.not);
              setStatus(v.durum);
              if (v.durum === "uygun") window.setTimeout(() => void save("uygun"), 400);
            }}
          />
        )}
      </div>

      <section aria-label="Cevap">
        <div role="radiogroup" aria-label="Gördüğün durum hangisine uyuyor?" className={styles.big3}>
          {MAIN.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={status === s.id}
              className={`${styles.bigBtn} ${styles["b_" + s.id]}`}
              onClick={() => {
                setStatus(s.id);
                if (s.id === "uygun") window.setTimeout(() => void save("uygun"), 220);
              }}
            >
              <span className={styles.bigIcon} aria-hidden="true">{s.icon}</span>
              <b>{s.label}</b>
            </button>
          ))}
        </div>
        <p className={styles.meaning}>
          {status && MAIN.find((x) => x.id === status)
            ? <><b>{STATUS_SHORT[status]}:</b> {guide?.[MAIN.find((x) => x.id === status)!.key] ?? MAIN.find((x) => x.id === status)!.fallback}</>
            : <>Gördüğün duruma en çok uyanı seç. <b>Uygun</b> dersen kaydedilir ve sonraki soruya geçilir.</>}
        </p>
        <div className={styles.minor}>
          <button type="button" aria-pressed={status === "kapsam_disi"} onClick={() => { setStatus("kapsam_disi"); window.setTimeout(() => void save("kapsam_disi"), 220); }}>
            Burada geçerli değil
          </button>
          <button type="button" aria-pressed={unchecked} onClick={() => setStatus("kontrol_edilemedi")}>
            Şu an bakamıyorum
          </button>
        </div>
      </section>

      {needsRisk && (
        <section className={styles.problem}>
          <h2>Eksiği kaydet</h2>
          {placeful && <div className={styles.field}>
            <span className={styles.fieldLabel}><b>1</b> Nerede?</span>
            <div className={styles.chips}>
              <button type="button" aria-pressed={zone === ""} onClick={() => setZone("")}>{m.segment === "ev" ? "Evin geneli" : "Bina geneli"}</button>
              {zones.slice(0, 14).map((z) => (
                <button key={z} type="button" aria-pressed={zone === z} onClick={() => setZone(z)}>{z}</button>
              ))}
            </div>
            <input className={styles.input} placeholder={m.segment === "ev" ? "Listede yoksa yaz: ör. balkon" : "Listede yoksa yaz: ör. B blok 2. kat koridor"} value={zones.includes(zone) ? "" : zone} onChange={(e) => setZone(e.target.value)} maxLength={60} />
          </div>}
          <div className={styles.field}>
            <span className={styles.fieldLabel}><b>{n(2)}</b> Ne gördün? <span className="muted">(kısa not)</span></span>
            <textarea className={styles.input} placeholder="Ör. dolap duvara bağlı değil" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          </div>
          <div className={`${styles.riskLine} ${risk.level === "kritik" || risk.level === "yuksek" ? styles.riskHot : ""}`}>
            <span>
              Önem: <b>{LEVEL_LABEL[risk.level]}</b>
              {risk.dueDays ? <> · {risk.dueDays} gün içinde düzeltilmeli</> : null}
            </span>
            <button type="button" className={styles.textBtn} onClick={() => setTune(!tune)} aria-expanded={tune}>{tune ? "Kapat" : "Değiştir"}</button>
          </div>
          {tune && (
            <div className={styles.tune}>
              <p className="muted">Bu soru için önerilen değerler seçili. Emin değilsen değiştirme.</p>
              <Stepper label="Ne kadar olası?" value={likelihood} onChange={setLikelihood} text={LIKELIHOOD_TEXT} />
              <Stepper label="Olursa ne kadar ağır?" value={severity} onChange={setSeverity} text={SEVERITY_TEXT} />
            </div>
          )}
        </section>
      )}

      {unchecked && (
        <section className={styles.problem}>
          <h2>Neden bakamıyorsun?</h2>
          <textarea id="neden" className={styles.input} placeholder="Ör. Kazan dairesi kilitliydi, anahtar teknik sorumluda." value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>Soru açık kalır; tarama haritasında “Bakılamayan sorular” listesinde görünür, sonra dönüp cevaplarsın.</p>
        </section>
      )}

      <p className={styles.basis}>Dayanak: {item.basis}</p>

      <footer className={styles.foot}>
        <button type="button" className="btn" disabled={index === 0} onClick={() => setIndex(index - 1)}>‹ Önceki</button>
        {needsRisk || unchecked ? (
          <button type="button" className="btn btn-signal" disabled={!canSave} onClick={() => status && void save(status)}>Kaydet ve devam ›</button>
        ) : (
          <button type="button" className="btn" disabled={index === items.length - 1} onClick={() => setIndex(index + 1)}>{saved ? "Sonraki ›" : "Atla ›"}</button>
        )}
      </footer>

      {toast && (
        <div className={styles.toast} role="status">
          <span>✓ {toast.text}</span>
          <button type="button" onClick={() => { setIndex(toast.back); setView({ kind: "soru" }); setToast(null); }}>Düzelt</button>
        </div>
      )}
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

/** İlk kez başlayana üç cümlede nasıl yapılacağını anlatır. */
function HowTo() {
  return (
    <section className={styles.howto}>
      <b>Nasıl yapılır? Üç adım:</b>
      <ol>
        <li><span>1</span>Bir alan seç ya da “Taramaya başla”ya bas. Telefonu alıp o alanı gez.</li>
        <li><span>2</span>Her soruda gördüğüne göre <b>Uygun</b>, <b>Kısmen</b> ya da <b>Uygun değil</b> de. “Neye bakacaksın?” kutusu ne kontrol edeceğini söyler.</li>
        <li><span>3</span>Eksik varsa yerini seç, fotoğrafını çek. Gerisini uygulama hesaplar.</li>
      </ol>
      <p className="muted">Uzman olmana gerek yok. Emin olmadığın soruyu atlayıp sonra dönebilirsin; her şey otomatik kaydedilir.</p>
    </section>
  );
}

/** İlgili soruda konumun tehlike bilgisini hatırlatır (karar değerlendiricinindir). */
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
