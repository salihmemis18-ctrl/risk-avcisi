import Link from "next/link";
import { AREAS, CHECKLIST, CHECKLIST_VERSION } from "@/core/checklist";
import { firebaseConfigured } from "@/data/firebase-repo";

export default function Home() {
  return (
    <main style={{ maxWidth: 1080, margin: "0 auto", padding: "32px 24px 80px", display: "flex", flexDirection: "column", gap: 56 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span className="wordmark" style={{ fontSize: 26 }}>risk avcısı<span>.</span></span>
        {firebaseConfigured() ? (
          <Link href="/giris" className="btn btn-ink" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}>Giriş yap</Link>
        ) : (
          <span className="label">Sürüm {CHECKLIST_VERSION} · demo</span>
        )}
      </header>

      <h1 style={{ fontSize: "clamp(48px, 9vw, 92px)", lineHeight: 0.95 }}>
        Riski bul.<br />Kapat.<br /><span style={{ color: "var(--signal)" }}>Kanıtla.</span>
      </h1>

      <section className="section" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 32 }}>
        {[
          { no: "01", t: "Saha taraması", d: "Telefonda, madde madde. İnternet yoksa da çalışır.", href: "/saha", b: "Taramayı aç" },
          { no: "02", t: "Okul paneli", d: "Puan, kampüsler, belge durumu. Sahadaki her cevap anında görünür.", href: "/panel", b: "Paneli aç" },
          { no: "03", t: "Eylemler", d: "Bulguya sorumlu ata, kanıtla kapat. Geciken iş kırmızıya döner.", href: "/eylemler", b: "Eylemleri aç" },
          { no: "04", t: "Rapor", d: "Kuruma verilecek imzalı rapor. Tek tuşla PDF.", href: "/rapor", b: "Raporu aç" },
        ].map((x) => (
          <div key={x.no}>
            <span className="label">{x.no}</span>
            <h2 style={{ fontSize: 24, margin: "6px 0 8px" }}>{x.t}</h2>
            <p className="muted" style={{ margin: "0 0 14px" }}>{x.d}</p>
            <Link href={x.href} className="btn btn-ink" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}>{x.b}</Link>
          </div>
        ))}
      </section>

      <section className="section">
        <span className="label">{AREAS.length} alan · {CHECKLIST.length} madde</span>
        <ol style={{ columns: 2, columnGap: 48, margin: "12px 0 0", padding: 0, listStyle: "none" }}>
          {AREAS.map((a) => (
            <li key={a.id} className="row" style={{ breakInside: "avoid" }}>
              <span>{a.name}</span>
              <span className="m muted">{String(a.no).padStart(2, "0")}</span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
