"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { guidePath, type PathInput } from "@/core/path";
import type { Membership } from "@/data/firebase-repo";
import { allowed } from "./AuthProvider";
import s from "./guide.module.css";

/** "Şimdi ne yapmalıyım?" kartı: sıradaki adımı büyük, diğerlerini küçük gösterir. */
export function NextStep({ m, input }: { m: Membership; input: PathInput }) {
  const steps = guidePath(input);
  const doneCount = steps.filter((x) => x.done).length;
  const next = steps.find((x) => !x.done);
  const [showAll, setShowAll] = useState(false);
  if (!next) {
    return (
      <section className={`${s.card} ${s.allDone}`}>
        <span className="label">Yol haritası · {steps.length}/{steps.length}</span>
        <strong>Temel adımların hepsi tamam.</strong>
        <p>Bundan sonrası düzen: yeni bulguları kapatın, yılda bir taramayı ve tatbikatı tekrarlayın.</p>
      </section>
    );
  }
  const can = allowed(m, next.need);
  return (
    <section className={s.card} aria-label="Sıradaki adım">
      <div className={s.top}>
        <span className="label">Şimdi ne yapmalıyım? · {doneCount}/{steps.length} adım tamam</span>
        <div className={s.dots} aria-hidden="true">
          {steps.map((x) => <span key={x.id} className={x.done ? s.dotDone : x.id === next.id ? s.dotNow : ""} />)}
        </div>
      </div>
      <strong className={s.title}>{steps.indexOf(next) + 1}. {next.title}</strong>
      <p className={s.why}>{next.why}</p>
      <p className={s.how}>{can || !next.whoElse ? next.how : next.whoElse}</p>
      <div className={s.actions}>
        {(can || !next.whoElse) && <Link href={next.href} className="btn btn-signal">{next.cta}</Link>}
        <button type="button" className="btn" onClick={() => setShowAll(!showAll)} aria-expanded={showAll}>
          {showAll ? "Adımları gizle" : "Tüm adımlar"}
        </button>
      </div>
      {showAll && (
        <ol className={s.all}>
          {steps.map((x, i) => (
            <li key={x.id} className={x.done ? s.liDone : x.id === next.id ? s.liNow : ""}>
              <span className={s.mark} aria-hidden="true">{x.done ? "✓" : i + 1}</span>
              <span>
                <b>{x.title}</b>
                <span className="muted">{x.done ? "Tamam" : x.why}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** Her sayfanın başında: "Bu sayfa ne işe yarar?" İlk ziyarette açık, "Anladım" deyince küçülür. */
export function PageHelp({ id, title = "Bu sayfa ne işe yarar?", children }: { id: string; title?: string; children: ReactNode }) {
  const key = `ra.help.${id}`;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      setOpen(localStorage.getItem(key) !== "1");
    } catch {
      setOpen(true);
    }
  }, [key]);
  if (!open)
    return (
      <button type="button" className={s.helpLink} onClick={() => setOpen(true)}>
        <span aria-hidden="true">?</span> {title}
      </button>
    );
  return (
    <aside className={s.help}>
      <b>{title}</b>
      <div className={s.helpBody}>{children}</div>
      <div className={s.actions}>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            try { localStorage.setItem(key, "1"); } catch { /* yok say */ }
            setOpen(false);
          }}
        >
          Anladım
        </button>
        <Link href="/rehber" className={s.helpMore}>Bilmediğin bir kelime mi var? Rehber ve sözlük →</Link>
      </div>
    </aside>
  );
}
