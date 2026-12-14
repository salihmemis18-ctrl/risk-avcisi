"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  buildingToText, cellKey, defaultBuilding, MODEL_NOTE, parseBuilding, placeFindings, QUAKE, quakeView, worst,
} from "@/core/building";
import { pgaClass } from "@/core/hazards";
import { LEVEL_LABEL } from "@/core/scoring";
import type { Finding, SegmentId } from "@/core/types";
import { getRepo } from "@/data";
import Shell from "@/components/Shell";
import { EmptyOrg, Redirect } from "@/components/EmptyOrg";
import { PageHelp } from "@/components/Guide";
import { visibleSites } from "@/data/firebase-repo";
import { allowed, useAuth } from "@/components/AuthProvider";
import { useSelectedSite } from "@/components/session";
import { useOrgData, type SiteRow } from "@/components/useOrgData";
import st from "./bina.module.css";

type Phase = "yok" | "sarsinti" | "sonra" | "ozet";

export default function BinaPage() {
  const { membership } = useAuth();
  const { org, rows, error, loaded, reload } = useOrgData(membership?.orgId, membership ? visibleSites(membership) : undefined);
  const [selected, setSelected] = useSelectedSite();

  return (
    <Shell active="bina">
      {(m) => {
        if (!allowed(m, "finding.view")) return <Redirect to="/profil" />;
        if (error) return <p className="signal">{error}</p>;
        if (loaded && rows.length === 0) return <EmptyOrg m={m} />;
        const row = rows.find((r) => r.site.id === selected) ?? rows[0];
        if (!org || !row) return <p className="muted">Yükleniyor…</p>;
        return (
          <>
            <header className={st.head}>
              <span className="label">{org.name} · {row.site.name}</span>
              <h1>{m.segment === "ev" ? "Ev modeli" : "Bina modeli"}</h1>
              {rows.length > 1 && (
                <div className={st.sites}>
                  {rows.map((r) => (
                    <button key={r.site.id} type="button" className={`btn ${r.site.id === row.site.id ? "btn-ink" : ""}`} onClick={() => setSelected(r.site.id)}>
                      {r.site.name}
                    </button>
                  ))}
                </div>
              )}
            </header>
            <PageHelp id="bina">
              <p>Taramada bulunan eksikler, sahada yazılan yere göre ilgili bloğa ve kata yerleşir. <b>Kırmızı</b> acil, <b>turuncu</b> yüksek, <b>sarı</b> orta, <b>yeşil</b> eksik bulunmayan yer.</p>
              <p><b>“Deprem senaryosunu oynat”</b> düğmesi, sarsıntı sırasında ve hemen sonrasında hangi eksiklerin can yakacağını sırayla gösterir. Bu bir yapısal analiz değildir; binanın sağlamlığı hakkında bilgi vermez.</p>
            </PageHelp>
            <Model key={row.site.id} row={row} segment={m.segment} canEdit={allowed(m, "org.manage")} onSaved={reload} orgId={org.id} />
          </>
        );
      }}
    </Shell>
  );
}

function Model({ row, segment, canEdit, onSaved, orgId }: { row: SiteRow; segment: SegmentId; canEdit: boolean; onSaved: () => Promise<void>; orgId: string }) {
  const building = row.site.building ?? defaultBuilding(segment);
  const isSample = !row.site.building;
  const findings = row.s.findings;
  const place = useMemo(() => placeFindings(building, findings), [building, findings]);
  const q = useMemo(() => quakeView(findings, row.assessment.answers), [findings, row.assessment.answers]);
  const [phase, setPhase] = useState<Phase>("yok");
  const [cell, setCell] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function play() {
    timers.current.forEach(clearTimeout);
    setCell(null);
    setPhase("sarsinti");
    timers.current = [
      window.setTimeout(() => setPhase("sonra"), 4200),
      window.setTimeout(() => setPhase("ozet"), 8400),
    ];
  }

  const active = phase === "sarsinti" ? q.during : phase === "sonra" ? q.after : phase === "ozet" ? [...q.during, ...q.after] : [];
  const activeIds = new Set(active.map((f) => f.id));
  const pga = row.site.hazards?.pga475;
  const pgaInfo = pga !== undefined ? pgaClass(pga) : null;
  const ev = segment === "ev";

  const selectedList = cell === "genel" ? place.general : cell ? place.cells.get(cell) ?? [] : null;
  const cellName = (key: string) => {
    if (key === "genel") return ev ? "Evin geneli" : "Bina geneli";
    const [b, f] = key.split(":").map(Number);
    const blk = building.blocks[b];
    return f >= 0 && blk.floors.length > 1 ? `${blk.name} · ${blk.floors[f]}` : blk.floors.length > 1 ? `${blk.name} · kat belirtilmemiş` : blk.name;
  };

  return (
    <>
      <section className={st.facts}>
        <div className={q.performance === "yapildi" ? st.factOk : st.factBad}>
          <span className="label">{ev ? "Binanın deprem dayanımı" : "Deprem performans değerlendirmesi"}</span>
          <strong>{q.performance === "yapildi" ? "Yapılmış" : q.performance === "eksik" ? "Yapılmamış" : "Bilinmiyor"}</strong>
          <span>
            {q.performance === "yapildi"
              ? "Sağlamlık bu değerlendirmeye dayanır, bu modele değil."
              : "Binanın depremde nasıl davranacağını yalnızca yetkili bir mühendislik değerlendirmesi söyler. Bu en önemli eksiktir."}
          </span>
        </div>
        <div>
          <span className="label">Konumun deprem tehlikesi</span>
          <strong>{pgaInfo ? pgaInfo.label : "Girilmemiş"}</strong>
          <span>{pgaInfo ? `475 yıllık yer ivmesi ${pga} g (AFAD Türkiye Deprem Tehlike Haritası).` : <>Genel bakış&apos;taki konum kartından girilebilir.</>}</span>
        </div>
        <div>
          <span className="label">Depremde devreye girecek eksik</span>
          <strong className={q.during.length + q.after.length ? "signal" : ""}>{q.during.length + q.after.length}</strong>
          <span>{q.during.length} sarsıntı sırasında, {q.after.length} sonrasında.</span>
        </div>
      </section>

      <div className={st.toolbar}>
        <button type="button" className="btn btn-signal" onClick={play} disabled={phase === "sarsinti" || phase === "sonra"}>
          {phase === "yok" ? "Deprem senaryosunu oynat" : phase === "ozet" ? "Tekrar oynat" : "Oynatılıyor…"}
        </button>
        {phase !== "yok" && <button type="button" className="btn" onClick={() => { timers.current.forEach(clearTimeout); setPhase("yok"); }}>Normal görünüm</button>}
        {canEdit && <button type="button" className="btn" onClick={() => setEditing(!editing)}>{ev ? "Odaları düzenle" : "Binayı düzenle"}</button>}
        <span className={st.legend}>
          <i className={st.lk} />Kritik <i className={st.ly} />Yüksek <i className={st.lo} />Orta <i className={st.lg} />Eksik yok
        </span>
      </div>

      {isSample && (
        <p className={st.sample}>
          Örnek yerleşim gösteriliyor. {canEdit ? `“${ev ? "Odaları" : "Binayı"} düzenle” ile kendi ${ev ? "odalarınızı" : "blok ve katlarınızı"} yazın.` : "Yöneticiniz kendi binanızı tanımlayabilir."}
        </p>
      )}
      {row.s.progress.answered < row.s.progress.total && (
        <p className={st.sample}>
          Tarama henüz bitmedi ({row.s.progress.answered}/{row.s.progress.total} soru). Yeşil, “eksik bulunmadı” demektir; bakılmamış yerler de yeşil görünebilir.
        </p>
      )}
      {editing && <Editor initial={buildingToText(building)} ev={ev} onCancel={() => setEditing(false)} onSave={async (text) => {
        await getRepo().setBuilding({ orgId, siteId: row.site.id }, parseBuilding(text));
        setEditing(false);
        await onSaved();
      }} />}

      <div className={st.stage}>
        <div className={`${st.scene} ${phase === "sarsinti" ? st.shake : ""}`}>
          <div className={st.blocks}>
            {building.blocks.map((b, bi) => {
              const floors = b.floors.length > 1 ? b.floors.map((f, fi) => ({ label: f, key: cellKey(bi, fi) })).reverse() : [{ label: b.floors[0] ?? "", key: cellKey(bi, b.floors.length === 1 ? 0 : -1) }];
              const loose = b.floors.length > 1 ? place.cells.get(cellKey(bi, -1)) ?? [] : [];
              return (
                <div key={bi} className={st.block} style={{ flexGrow: Math.max(1, b.floors.length > 1 ? 1.4 : 1) }}>
                  {floors.map((fl) => {
                    const list = place.cells.get(fl.key) ?? [];
                    const w = worst(list);
                    const hot = list.some((f) => activeIds.has(f.id));
                    const dim = phase !== "yok" && !hot;
                    const n = list.filter((f) => f.state !== "kapandi").length;
                    return (
                      <button
                        key={fl.key}
                        type="button"
                        className={`${st.cell} ${w ? st[w] : st.clean} ${hot ? st.hot : ""} ${dim ? st.dim : ""} ${cell === fl.key ? st.sel : ""}`}
                        onClick={() => setCell(cell === fl.key ? null : fl.key)}
                        aria-label={`${cellName(fl.key)}: ${n} açık eksik`}
                      >
                        <span className={st.floorName}>{fl.label || " "}</span>
                        {n > 0 && <span className={st.count}>{n}</span>}
                      </button>
                    );
                  })}
                  {loose.length > 0 && (
                    <button type="button" className={`${st.loose} ${loose.some((f) => activeIds.has(f.id)) ? st.hot : ""}`} onClick={() => setCell(cell === cellKey(bi, -1) ? null : cellKey(bi, -1))}>
                      Kat belirtilmemiş: {loose.filter((f) => f.state !== "kapandi").length}
                    </button>
                  )}
                  <span className={st.blockName}>{b.name}</span>
                </div>
              );
            })}
          </div>
          <div className={st.ground} aria-hidden="true" />
        </div>
        {place.general.length > 0 && (
          <button type="button" className={`${st.general} ${place.general.some((f) => activeIds.has(f.id)) ? st.hot : ""} ${cell === "genel" ? st.sel : ""}`} onClick={() => setCell(cell === "genel" ? null : "genel")}>
            {ev ? "Evin geneli" : "Bina geneli"} (yeri belirtilmemiş): <b>{place.general.filter((f) => f.state !== "kapandi").length}</b> açık eksik
          </button>
        )}
      </div>

      {phase !== "yok" && (
        <section className={st.story} aria-live="polite">
          {(phase === "sarsinti" || phase === "ozet") && (
            <QuakeList title="1. Sarsıntı sırasında" sub="İlk 30–60 saniye: çök-kapan-tutun anı." list={q.during} empty="Sarsıntı anında yaralanmaya yol açacak açık eksik bulunmadı." cellOf={(f) => f.zone} />
          )}
          {(phase === "sonra" || phase === "ozet") && (
            <QuakeList title="2. Sarsıntıdan hemen sonra" sub="Tahliye, ikincil yangın ve yoklama." list={q.after} empty="Tahliyeyi ya da yoklamayı aksatacak açık eksik bulunmadı." cellOf={(f) => f.zone} />
          )}
          {phase === "ozet" && (
            <p className={st.next}>
              Bu eksiklerin {q.during.length + q.after.length} tanesini kapatmak, depremde {ev ? "evinizde" : "bu binada"} yaşanacak yaralanmaları ve kaosu azaltır.
              {" "}<Link href="/siper">En az işle hangi sırayla? →</Link>
            </p>
          )}
        </section>
      )}

      {selectedList && phase === "yok" && (
        <section className={st.story}>
          <h2>{cellName(cell!)}</h2>
          {selectedList.length === 0 ? <p className="muted">Burada taramada bulunan eksik yok.</p> : (
            <ul className={st.qlist}>
              {selectedList.map((f) => (
                <li key={f.id} className={f.state === "kapandi" ? st.closed : ""}>
                  <span className={`sev ${f.level}`} />
                  <span><b>{f.title}</b><span className="muted"> · {LEVEL_LABEL[f.level]}{f.state === "kapandi" ? " · kapandı" : f.owner ? ` · ${f.owner}` : " · sorumlu yok"}</span></span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/eylemler">Eylemlere git →</Link>
        </section>
      )}

      <p className={st.note}>{MODEL_NOTE}</p>
    </>
  );
}

function QuakeList({ title, sub, list, empty, cellOf }: { title: string; sub: string; list: Finding[]; empty: string; cellOf: (f: Finding) => string | undefined }) {
  return (
    <div className={st.qblock}>
      <h2>{title}</h2>
      <p className="muted">{sub}</p>
      {list.length === 0 ? <p className={st.okline}>{empty}</p> : (
        <ul className={st.qlist}>
          {list.map((f) => (
            <li key={f.id}>
              <span className={`sev ${f.level}`} />
              <span>
                <b>{QUAKE[f.itemId].text}</b>
                <span className="muted"> · {cellOf(f) ?? "yeri belirtilmemiş"} · {f.title}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Editor({ initial, ev, onSave, onCancel }: { initial: string; ev: boolean; onSave: (t: string) => Promise<void>; onCancel: () => void }) {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const parsed = parseBuilding(text);
  return (
    <section className={st.editor}>
      <label className="label" htmlFor="bina-metin">{ev ? "Odalar" : "Bloklar ve katlar"}</label>
      <textarea id="bina-metin" rows={7} value={text} onChange={(e) => setText(e.target.value)} />
      <p className="muted">
        {ev
          ? "Her satıra bir oda yazın: Salon, Mutfak, Çocuk odası…"
          : "Her satıra bir blok. Katı olan bloklarda iki nokta koyup katları alttan üste virgülle yazın. Örnek: “A blok: Bodrum, Zemin kat, 1. kat, 2. kat”. Tek katlı yerler için sadece adını yazın: “Spor salonu”."}
        {" "}Sahada “Nerede?” kutusuna yazılan yerler bu adlarla eşleşir.
      </p>
      {err && <p className="signal">{err}</p>}
      <div className={st.toolbar}>
        <button type="button" className="btn btn-ink" disabled={busy || parsed.blocks.length === 0} onClick={async () => {
          setBusy(true); setErr(null);
          try { await onSave(text); } catch (e) { setErr(e instanceof Error ? e.message : "Kaydedilemedi."); } finally { setBusy(false); }
        }}>Kaydet ({parsed.blocks.length} {ev ? "oda" : "blok"})</button>
        <button type="button" className="btn" onClick={onCancel}>Vazgeç</button>
      </div>
    </section>
  );
}

