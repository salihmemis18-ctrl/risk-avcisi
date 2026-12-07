"use client";

import { useEffect, useState } from "react";

/** Service worker'ı kaydeder. Geliştirme ortamında çalışmaz. */
export function RegisterSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** "Telefona yükle" düğmesi: Android/Chrome'da doğrudan, iPhone'da yönergeyle. */
export function InstallApp() {
  const [evt, setEvt] = useState<BIP | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    setInstalled(!!standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as BIP); };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (installed) return <p className="muted" style={{ margin: 0 }}>Uygulama bu cihazda yüklü.</p>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <button
        type="button"
        className="btn btn-ink"
        onClick={async () => {
          if (evt) { await evt.prompt(); await evt.userChoice; setEvt(null); } else setHelp(true);
        }}
      >
        Telefona uygulama olarak yükle
      </button>
      {help && (
        <p className="muted" style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
          {ios
            ? "iPhone'da Safari ile aç, alttaki Paylaş düğmesine dokun, “Ana Ekrana Ekle”yi seç."
            : "Tarayıcının menüsünden (⋮) “Uygulamayı yükle” ya da “Ana ekrana ekle”yi seç."}
        </p>
      )}
    </div>
  );
}
