export const metadata = { title: "Çevrimdışı · Risk Avcısı" };

export default function Cevrimdisi() {
  return (
    <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
      <div style={{ maxWidth: 420, display: "flex", flexDirection: "column", gap: 14 }}>
        <h1 style={{ fontFamily: "var(--f-display)", fontSize: 32, margin: 0 }}>İnternet yok.</h1>
        <p className="muted" style={{ margin: 0, lineHeight: 1.6 }}>
          Daha önce açtığın ekranlar çalışmaya devam eder; saha cevapların cihazda saklanır ve bağlantı gelince kendiliğinden gönderilir.
        </p>
        <a className="btn btn-ink" href="/panel">Tekrar dene</a>
      </div>
    </main>
  );
}
