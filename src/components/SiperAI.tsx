"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { postAI, streamAI } from "./ai-client";
import s from "./ai.module.css";
import type { SegmentId } from "@/core/types";

// ---------------------------------------------------------------- küçük Markdown

function inline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) => (p.startsWith("**") && p.endsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : <Fragment key={i}>{p}</Fragment>));
}

/** Yapay zekâ cevabını güvenli biçimde (HTML'siz) gösterir: başlık, madde, numaralı liste, kalın. */
export function Md({ text }: { text: string }) {
  const lines = text.split("\n");
  const out: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  const flush = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    out.push(<Tag key={out.length}>{list.items.map((it, i) => <li key={i}>{inline(it)}</li>)}</Tag>);
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    const ul = line.match(/^\s*[-*•]\s+(.*)$/);
    const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
    if (h) { flush(); const lvl = h[1].length; out.push(lvl <= 2 ? <h3 key={out.length}>{inline(h[2])}</h3> : <h4 key={out.length}>{inline(h[2])}</h4>); }
    else if (ul) { if (!list || list.ordered) { flush(); list = { ordered: false, items: [] }; } list.items.push(ul[1]); }
    else if (ol) { if (!list || !list.ordered) { flush(); list = { ordered: true, items: [] }; } list.items.push(ol[1]); }
    else if (!line.trim()) flush();
    else if (/^-{3,}$/.test(line.trim())) { flush(); out.push(<hr key={out.length} />); }
    else { flush(); out.push(<p key={out.length}>{inline(line)}</p>); }
  }
  flush();
  return <div className={s.md}>{out}</div>;
}

export function AiBadge({ children = "SİPER AI" }: { children?: ReactNode }) {
  return <span className={s.badge}><span className={s.spark} aria-hidden="true">✦</span>{children}</span>;
}

function Thinking() {
  return <span className={s.thinking} aria-label="Düşünüyor"><i /><i /><i /></span>;
}

// ---------------------------------------------------------------- asistan

interface Msg { role: "user" | "assistant"; content: string }

const WHO: Record<SegmentId, string> = { okul: "Öğretmenlere ve velilere", kurum: "Çalışanlara", kobi: "Çalışanlarıma", ev: "Çocuklara ve aileye" };
const suggestFor = (seg: SegmentId) => [
  "Bu ay ilk yapmam gereken 3 iş ne?",
  "Yangın çıksa en zayıf halkamız ne?",
  "Depremde bizi en çok ne zorlar?",
  "Az bütçeyle en çok neyi iyileştirebilirim?",
  `${WHO[seg]} bu eksikleri nasıl anlatayım?`,
];

const docsFor = (seg: SegmentId) => [
  { kind: "plan", title: seg === "ev" ? "Aile afet planı taslağı" : "Acil durum planı taslağı", desc: "Tarama sonucuna göre bölüm bölüm plan; bilinen eksikler dahil.", icon: "📋" },
  seg === "ev"
    ? { kind: "rapor", title: "Aile özeti", desc: "Evin durumu, önce yapılacak işler ve 30 günlük plan; aileyle paylaşmak için.", icon: "📊" }
    : { kind: "rapor", title: seg === "kobi" ? "İşletme raporu" : "Yönetici raporu", desc: seg === "kobi" ? "İşletme sahibi için 1-2 sayfalık özet ve 30 günlük plan." : "Yönetim kurulu ya da müdür için 1-2 sayfalık özet ve 30 günlük plan.", icon: "📊" },
  { kind: "tatbikat", title: seg === "ev" ? "Aile tatbikatı" : "Tatbikat senaryosu", desc: "Gerçek zayıf halkalarınızı sınayan, dakika dakika tatbikat akışı.", icon: "🎯" },
] as const;

export function Assistant({ context, initial, segment = "okul" }: { context: string; initial?: string; segment?: SegmentId }) {
  const SUGGEST = suggestFor(segment);
  const DOCS = docsFor(segment);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [doc, setDoc] = useState<{ kind: string; title: string; text: string; busy: boolean; err?: string } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const sentInitial = useRef(false);

  async function ask(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    setErr(null);
    setInput("");
    const next: Msg[] = [...msgs, { role: "user", content: question }];
    setMsgs([...next, { role: "assistant", content: "" }]);
    setBusy(true);
    try {
      await streamAI("sohbet", { context, messages: next }, (all) => setMsgs([...next, { role: "assistant", content: all }]));
    } catch (e) {
      setMsgs(next);
      setErr(e instanceof Error ? e.message : "Cevap alınamadı.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (initial && !sentInitial.current) { sentInitial.current = true; void ask(initial); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [msgs]);

  async function makeDoc(kind: string, title: string) {
    setDoc({ kind, title, text: "", busy: true });
    try {
      const text = await streamAI("taslak", { kind, context }, (all) => setDoc({ kind, title, text: all, busy: true }));
      setDoc({ kind, title, text, busy: false });
    } catch (e) {
      setDoc({ kind, title, text: "", busy: false, err: e instanceof Error ? e.message : "Üretilemedi." });
    }
  }

  return (
    <div className={s.assistant}>
      <section className={`${s.panel} ${s.glow}`}>
        <header className={s.chatHead}>
          <div className={s.orb} aria-hidden="true"><span /></div>
          <div>
            <b>SİPER Asistan</b>
            <small>Kurumunuzun tarama verisini okuyarak cevap verir</small>
          </div>
          <AiBadge />
        </header>
        <div className={s.chat} aria-live="polite">
          {msgs.length === 0 && (
            <div className={s.empty}>
              <p>Bir soru sorun ya da aşağıdakilerden birini seçin. Cevaplar yalnızca bu yerin tarama verisine dayanır.</p>
              <div className={s.chips}>
                {SUGGEST.map((q) => <button key={q} type="button" onClick={() => void ask(q)}>{q}</button>)}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={m.role === "user" ? s.me : s.bot}>
              {m.role === "assistant" ? (m.content ? <Md text={m.content} /> : <Thinking />) : m.content}
            </div>
          ))}
          {err && <p className={s.err}>{err}</p>}
          <div ref={endRef} />
        </div>
        <form className={s.ask} onSubmit={(e) => { e.preventDefault(); void ask(input); }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ör. Kazan dairesinde en büyük risk ne?" maxLength={500} aria-label="Soru" />
          <button type="submit" className="btn btn-signal" disabled={busy || !input.trim()}>{busy ? "…" : "Sor"}</button>
        </form>
        <p className={s.fine}>Yapay zekâ hata yapabilir; önemli kararları uzmanla doğrulayın. Gerçek bir acil durumda 112&apos;yi arayın.</p>
      </section>

      <section className={s.side}>
        <div className={s.panel}>
          <header className={s.sideHead}><b>Belge üret</b><AiBadge>Taslak</AiBadge></header>
          <ul className={s.docs}>
            {DOCS.map((d) => (
              <li key={d.kind}>
                <button type="button" onClick={() => void makeDoc(d.kind, d.title)} disabled={doc?.busy}>
                  <span className={s.docIcon} aria-hidden="true">{d.icon}</span>
                  <span><b>{d.title}</b><small>{d.desc}</small></span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {doc && (
        <section className={`${s.panel} ${s.docView}`}>
          <header className={s.sideHead}>
            <b>{doc.title}</b>
            <div className={s.row}>
              {doc.busy && <Thinking />}
              {!doc.busy && doc.text && (
                <>
                  <button type="button" className="btn btn-sm" onClick={() => void navigator.clipboard?.writeText(doc.text)}>Kopyala</button>
                  <button type="button" className="btn btn-sm" onClick={() => printDoc(doc.title, doc.text)}>Yazdır / PDF</button>
                </>
              )}
              <button type="button" className="btn btn-sm" onClick={() => setDoc(null)}>Kapat</button>
            </div>
          </header>
          {doc.err ? <p className={s.err}>{doc.err}</p> : doc.text ? <Md text={doc.text} /> : <p className="muted">Taslak yazılıyor…</p>}
        </section>
      )}
    </div>
  );
}

function printDoc(title: string, text: string) {
  const w = window.open("", "_blank");
  if (!w) return;
  const esc = (t: string) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
  const html = text
    .split("\n")
    .map((l) => {
      const h = l.match(/^(#{1,4})\s+(.*)$/);
      if (h) return `<h${Math.min(4, h[1].length + 1)}>${esc(h[2])}</h${Math.min(4, h[1].length + 1)}>`;
      if (/^\s*[-*•]\s+/.test(l)) return `<li>${esc(l.replace(/^\s*[-*•]\s+/, ""))}</li>`;
      if (/^\s*\d+[.)]\s+/.test(l)) return `<li>${esc(l.replace(/^\s*\d+[.)]\s+/, ""))}</li>`;
      return l.trim() ? `<p>${esc(l)}</p>` : "";
    })
    .join("\n")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  w.document.write(`<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;line-height:1.55;color:#111;padding:0 20px}h2{margin-top:28px}li{margin:4px 0 4px 18px}</style></head><body><h1>${esc(title)}</h1>${html}<p style="color:#666;font-size:12px;margin-top:32px">Risk Avcısı · SİPER tarafından üretilmiş taslaktır.</p></body></html>`);
  w.document.close();
  w.focus();
  w.print();
}

// ---------------------------------------------------------------- senaryo anlatıcısı

export function ScenarioStory({ scenario, context }: { scenario: string; context: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setText(""); setErr(null); }, [scenario]);
  return (
    <div className={`${s.story} ${text || busy ? s.glow : ""}`}>
      <div className={s.storyHead}>
        <AiBadge>Senaryo anlatıcısı</AiBadge>
        <button type="button" className="btn btn-sm" disabled={busy} onClick={async () => {
          setBusy(true); setErr(null); setText("");
          try { await streamAI("senaryo", { scenario, context }, setText); }
          catch (e) { setErr(e instanceof Error ? e.message : "Anlatılamadı."); }
          finally { setBusy(false); }
        }}>{text ? "Yeniden anlat" : "Bu senaryoyu kurumumuz için anlat"}</button>
      </div>
      {busy && !text && <Thinking />}
      {text && <Md text={text} />}
      {err && <p className={s.err}>{err}</p>}
    </div>
  );
}

// ---------------------------------------------------------------- fotoğraf incelemesi

export interface PhotoVerdict {
  uygun: boolean;
  durum: "uygun" | "kismen" | "uygun_degil" | "belirsiz";
  guven: "dusuk" | "orta" | "yuksek";
  gorulen: string;
  gerekce: string;
  not: string;
  kontrol: string;
  kisiVar: boolean;
}

const DURUM: Record<PhotoVerdict["durum"], string> = { uygun: "Uygun", kismen: "Kısmen", uygun_degil: "Uygun değil", belirsiz: "Fotoğraftan anlaşılmıyor" };
const GUVEN: Record<PhotoVerdict["guven"], string> = { dusuk: "düşük", orta: "orta", yuksek: "yüksek" };

export function PhotoCheck({ photo, question, look, onApply }: { photo: string; question: string; look: string; onApply: (v: PhotoVerdict) => void }) {
  const [v, setV] = useState<PhotoVerdict | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setV(null); setErr(null); }, [photo, question]);
  if (!v)
    return (
      <div className={s.photoAsk}>
        <button type="button" className={s.aiBtn} disabled={busy} onClick={async () => {
          setBusy(true); setErr(null);
          try { setV(await postAI<PhotoVerdict>("foto", { photo, question, look })); }
          catch (e) { setErr(e instanceof Error ? e.message : "İncelenemedi."); }
          finally { setBusy(false); }
        }}>
          <span className={s.spark} aria-hidden="true">✦</span>{busy ? "Fotoğraf inceleniyor…" : "Fotoğrafı yapay zekâyla incele"}
        </button>
        {err && <span className={s.err}>{err}</span>}
        <small className={s.fine}>Fotoğraf yalnızca bu inceleme için yapay zekâ servisine gönderilir. Kişi yüzü görünmeyen fotoğraf tercih edin.</small>
      </div>
    );
  return (
    <div className={`${s.verdict} ${s.glow}`}>
      <div className={s.storyHead}>
        <AiBadge>Fotoğraf incelemesi</AiBadge>
        <small className="muted">güven: {GUVEN[v.guven]}</small>
      </div>
      {!v.uygun ? <p>Fotoğraf bu soruyu değerlendirmeye uygun görünmüyor. {v.gorulen}</p> : (
        <>
          <p className={s.vTitle}>Öneri: <b className={s["v_" + v.durum]}>{DURUM[v.durum]}</b></p>
          <p><b>Görülen:</b> {v.gorulen}</p>
          <p><b>Gerekçe:</b> {v.gerekce}</p>
          {v.kontrol && <p><b>Yerinde kontrol et:</b> {v.kontrol}</p>}
        </>
      )}
      {v.kisiVar && <p className={s.err}>Fotoğrafta kişi yüzü görünüyor. KVKK açısından yüz görünmeyen bir fotoğraf çekmeniz önerilir.</p>}
      <div className={s.row}>
        {v.uygun && v.durum !== "belirsiz" && <button type="button" className="btn btn-sm btn-ink" onClick={() => onApply(v)}>Öneriyi uygula</button>}
        <button type="button" className="btn btn-sm" onClick={() => setV(null)}>Kapat</button>
      </div>
      <small className={s.fine}>Karar sizindir: öneriyi uygulasanız da yerinde gördüğünüze göre değiştirebilirsiniz.</small>
    </div>
  );
}
