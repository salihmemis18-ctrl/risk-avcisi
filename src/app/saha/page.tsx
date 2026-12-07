"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AREA_BY_ID, itemsFor } from "@/core/checklist";
import { LEVEL_LABEL, riskLevel } from "@/core/scoring";
import type { Answer, AnswerStatus, Scale } from "@/core/types";
import { DEMO_REF, getRepo } from "@/data";
import { useSiteData } from "@/components/useSiteData";
import { useRole } from "@/components/session";
import { can, ROLE_LABEL } from "@/core/permissions";
import styles from "./saha.module.css";

const STATUSES: { id: AnswerStatus; label: string }[] = [
  { id: "uygun", label: "Uygun" },
  { id: "kismen", label: "Kısmen" },
  { id: "uygun_degil", label: "Uygun değil" },
  { id: "kapsam_disi", label: "Kapsam dışı" },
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
  const { data, error, setData } = useSiteData(DEMO_REF);
  const online = useOnline();
  const [role, setRole] = useRole();
  const items = useMemo(() => (data ? itemsFor(data.assessment.segment) : []), [data?.assessment.segment]);
  const [index, setIndex] = useState<number | null>(null);

  // İlk açılışta ilk cevaplanmamış maddeye git.
  useEffect(() => {
    if (!data || index !== null) return;
    const first = items.findIndex((i) => !data.assessment.answers[i.id]);
    setIndex(first === -1 ? 0 : first);
  }, [data, items, index]);

  const item = index === null ? undefined : items[index];
  const saved = item && data ? data.assessment.answers[item.id] : undefined;

  const [status, setStatus] = useState<AnswerStatus | null>(null);
  const [likelihood, setLikelihood] = useState<Scale>(3);
  const [severity, setSeverity] = useState<Scale>(3);
  const [note, setNote] = useState("");

  // Madde değişince taslağı kayıtlı cevaptan ya da varsayılandan doldur.
  useEffect(() => {
    if (!item) return;
    setStatus(saved?.status ?? null);
    setLikelihood(saved?.likelihood ?? item.defaultLikelihood);
    setSeverity(saved?.severity ?? item.defaultSeverity);
    setNote(saved?.note ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id]);

  if (error) return <main className={styles.screen}><p>{error}</p></main>;
  if (!can(role, "saha.answer"))
    return (
      <main className={styles.screen}>
        <span className="label">Saha taraması</span>
        <h1 style={{ fontSize: 26 }}>Bu ekran değerlendirici içindir.</h1>
        <p className="muted">Şu anki rolün: {ROLE_LABEL[role]}. Demoda rolü değiştirerek deneyebilirsin.</p>
        <button type="button" className="btn btn-ink" onClick={() => setRole("assessor")}>Değerlendirici olarak devam et</button>
        <Link href="/panel">Panele dön</Link>
      </main>
    );
  if (!data || !item || index === null) return <main className={styles.screen}><p className="muted">Yükleniyor…</p></main>;

  const area = AREA_BY_ID[item.area];
  const inArea = items.filter((i) => i.area === item.area);
  const posInArea = inArea.findIndex((i) => i.id === item.id) + 1;
  const answeredCount = items.filter((i) => data.assessment.answers[i.id]).length;
  const needsRisk = status === "uygun_degil" || status === "kismen";
  const effL = status === "kismen" ? (Math.max(1, likelihood - 1) as Scale) : likelihood;
  const score = effL * severity;
  const risk = riskLevel(score);

  async function saveAndNext() {
    if (!data || !item || !status) return;
    const answer: Answer = {
      itemId: item.id,
      status,
      ...(needsRisk ? { likelihood, severity } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
      answeredAt: new Date().toISOString(),
      answeredBy: data.assessment.assessorId,
    };
    // Önce ekranda güncelle, sonra kaydet: sahada bekletmeyiz.
    setData({ ...data, assessment: { ...data.assessment, answers: { ...data.assessment.answers, [item.id]: answer } } });
    await getRepo().saveAnswer(data.assessment, answer);
    if (index !== null && index < items.length - 1) setIndex(index + 1);
  }

  return (
    <main className={styles.screen}>
      <header className={styles.head}>
        <div className={styles.topline}>
          <span className="label">{data.site.name} · Saha taraması</span>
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
                  {String(AREA_BY_ID[id].no).padStart(2, "0")} {AREA_BY_ID[id].name}
                </option>
              ))}
            </select>
          </label>
          <span className="m">{posInArea}/{inArea.length}</span>
        </div>
        <div className="bar" aria-label={`${answeredCount} / ${items.length} madde`}>
          <div style={{ width: `${(answeredCount / items.length) * 100}%` }} />
        </div>
        <span className="label">{answeredCount} / {items.length} madde · {area.name}</span>
      </header>

      <section className={styles.question}>
        <h1>{item.question}</h1>
        <span className="muted" style={{ fontSize: 12 }}>{item.basis}</span>
        <button type="button" className={styles.photo}>+ Fotoğraf ekle</button>
      </section>

      <div role="group" aria-label="Durum" className={styles.statuses}>
        {STATUSES.map((s) => (
          <button key={s.id} type="button" className="btn" aria-pressed={status === s.id} onClick={() => setStatus(s.id)}>
            {s.label}
          </button>
        ))}
      </div>

      {needsRisk && (
        <section className={styles.risk}>
          <Stepper label="Olasılık" value={likelihood} onChange={setLikelihood} />
          <Stepper label="Şiddet" value={severity} onChange={setSeverity} />
          <div className={styles.riskResult}>
            <span className="m">{effL} × {severity} = {score}</span>
            <span className={`m ${risk.level === "kritik" || risk.level === "yuksek" ? "signal" : ""}`}>
              {LEVEL_LABEL[risk.level].toLocaleUpperCase("tr")}{risk.dueDays ? ` · ${risk.dueDays} GÜN` : ""}
            </span>
          </div>
          <textarea
            className={styles.note}
            placeholder="Not: ne gördün, nerede?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
          />
        </section>
      )}

      <footer className={styles.foot}>
        <span className="label">
          {online ? "Çevrimiçi" : "Çevrimdışı"} · cevaplar cihazda tutulur{online ? "" : ", bağlantı gelince gönderilir"}
        </span>
        <div className={styles.nav}>
          <button type="button" className="btn" disabled={index === 0} onClick={() => setIndex(index - 1)}>Geri</button>
          <button type="button" className="btn btn-signal" disabled={!status} onClick={saveAndNext}>
            {index === items.length - 1 ? "Kaydet" : "Kaydet ve sonraki"}
          </button>
        </div>
      </footer>
    </main>
  );
}

function Stepper({ label, value, onChange }: { label: string; value: Scale; onChange: (v: Scale) => void }) {
  return (
    <div className={styles.stepper} role="group" aria-label={label}>
      <span>{label}</span>
      <div>
        {SCALE.map((n) => (
          <button key={n} type="button" aria-pressed={value === n} onClick={() => onChange(n)} className="m">
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}
