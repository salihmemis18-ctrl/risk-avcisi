// Tanıtım (demo) modu: canlı sitede de giriş yapmadan, örnek verilerle tüm rollerin ekranları gezilebilir.
// Demo verisi yalnızca bu tarayıcıda tutulur; gerçek veritabanına hiçbir şey yazılmaz.

import { firebaseConfigured } from "./firebase-repo";

const KEY = "ra.demo";

export function demoActive(): boolean {
  if (!firebaseConfigured()) return true;
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function enterDemo() {
  try {
    window.localStorage.setItem(KEY, "1");
  } catch {
    /* depolama kapalı */
  }
}

export function exitDemo() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* depolama kapalı */
  }
}
