// "Bir risk gördüm" bildirimleri ve QR kartları.
// QR ile gelen bildirim giriş gerektirmez; kural, bildirimin geçerli bir QR anahtarına dayandığını denetler.

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import type { AreaId, QrCard, ReportState, RiskReport, SegmentId } from "@/core/types";
import { firebase } from "./firebase-repo";
import { demoActive } from "./mode";
import { audit } from "./audit";

export const REPORT_STATE_LABEL: Record<ReportState, string> = {
  yeni: "Yeni",
  bulgu: "Bulguya çevrildi",
  cozuldu: "Çözüldü",
  risk_degil: "Risk değil",
};

const clean = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== "")) as T;

export interface NewReport {
  orgId: string;
  siteId: string;
  place: string;
  text: string;
  area?: AreaId;
  photo?: string;
  reporterUid?: string;
  reporterName?: string;
  via: "uygulama" | "qr";
  /** QR ile gelirken zorunlu. */
  token?: string;
}

export function validateReport(r: NewReport): string | null {
  if (r.place.trim().length < 2) return "Nerede olduğunu yaz (ör. 2. kat koridor).";
  if (r.text.trim().length < 5) return "Ne gördüğünü kısaca yaz.";
  if (r.text.length > 600 || r.place.length > 120) return "Metin çok uzun.";
  return null;
}

/* ---------------- Demo ---------------- */

const DKEY = "ra.demo.reports.v1";
function dLoad(): RiskReport[] {
  try {
    return JSON.parse(window.localStorage.getItem(DKEY) ?? "null") ?? demoSeed();
  } catch {
    return demoSeed();
  }
}
function dSave(list: RiskReport[]) {
  try {
    window.localStorage.setItem(DKEY, JSON.stringify(list.slice(0, 200)));
  } catch {
    /* depolama dolu */
  }
}
function demoSeed(): RiskReport[] {
  const ago = (h: number) => new Date(Date.now() - h * 36e5).toISOString();
  return [
    { id: "r1", orgId: "ornek", siteId: "kadikoy", place: "B blok 2. kat koridor", text: "Koridordaki yüksek dolap duvara bağlı değil, sallanıyor.", area: "afet", via: "qr", createdAt: ago(3), state: "yeni" },
    { id: "r2", orgId: "ornek", siteId: "kadikoy", place: "Spor salonu arka çıkış", text: "Acil çıkış kapısının önüne minderler yığılmış.", area: "yangin", reporterUid: "demo-staff", reporterName: "Ayşe Öğretmen", via: "uygulama", createdAt: ago(20), state: "yeni" },
    { id: "r3", orgId: "ornek", siteId: "atasehir", place: "Kantin", text: "Uzatma kablosuna üç cihaz takılı, priz ısınıyor.", area: "teknik", via: "qr", createdAt: ago(50), state: "cozuldu", handledBy: "Kampüs Müdürü", handledAt: ago(30), handleNote: "Kablo kaldırıldı, duvara ikinci priz çekildi." },
    { id: "r4", orgId: "ornek-holding", siteId: "gebze-fabrika", place: "Hat 2 yanı yürüme yolu", text: "Forklift yolu ile yaya yolu arasındaki sarı çizgi silinmiş.", area: "cevre", via: "qr", createdAt: ago(5), state: "yeni" },
    { id: "r5", orgId: "ornek-holding", siteId: "genel-merkez", place: "6. kat mutfak", text: "Yangın tüpünün önüne su damacanaları konmuş.", area: "yangin", reporterUid: "demo-staff", reporterName: "Çalışan", via: "uygulama", createdAt: ago(28), state: "yeni" },
  ];
}

/* ---------------- Bildirim yazma ---------------- */

export async function submitReport(r: NewReport): Promise<void> {
  const err = validateReport(r);
  if (err) throw new Error(err);
  const base = clean({
    siteId: r.siteId,
    place: r.place.trim(),
    text: r.text.trim(),
    area: r.area,
    photo: r.photo,
    reporterUid: r.reporterUid,
    reporterName: r.reporterName,
    via: r.via,
    token: r.token,
    state: "yeni" as ReportState,
  });
  if (demoActive()) {
    const list = dLoad();
    list.unshift({ ...(base as Omit<RiskReport, "id" | "orgId" | "createdAt">), id: `r${Date.now()}`, orgId: r.orgId, createdAt: new Date().toISOString() });
    dSave(list);
    return;
  }
  await addDoc(collection(firebase().db, "orgs", r.orgId, "reports"), { ...base, createdAt: new Date().toISOString() });
}

/* ---------------- Okuma ---------------- */

/** Yönetici: kurumun (ya da yalnızca sorumlu olduğu yerlerin) bildirimleri. */
export async function listReports(orgId: string, siteIds?: string[]): Promise<RiskReport[]> {
  if (demoActive()) return dLoad().filter((x) => x.orgId === orgId && (!siteIds || siteIds.includes(x.siteId)));
  const col = collection(firebase().db, "orgs", orgId, "reports");
  const snaps = siteIds
    ? await Promise.all(siteIds.slice(0, 30).map((s) => getDocs(query(col, where("siteId", "==", s), orderBy("createdAt", "desc"), limit(100)))))
    : [await getDocs(query(col, orderBy("createdAt", "desc"), limit(200)))];
  return snaps
    .flatMap((sn) => sn.docs.map((d) => ({ ...(d.data() as Omit<RiskReport, "id" | "orgId">), id: d.id, orgId })))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Çalışan: kendi bildirimleri ve ne olduğu. */
export async function myReports(orgId: string, uid: string): Promise<RiskReport[]> {
  if (demoActive()) return dLoad().filter((x) => x.orgId === orgId && x.reporterUid === uid);
  const snap = await getDocs(query(collection(firebase().db, "orgs", orgId, "reports"), where("reporterUid", "==", uid), limit(50)));
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<RiskReport, "id" | "orgId">), id: d.id, orgId }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/* ---------------- Değerlendirme ---------------- */

export async function handleReport(
  r: RiskReport,
  p: { state: Exclude<ReportState, "yeni">; by: string; note?: string; itemId?: string },
): Promise<void> {
  const patch = clean({ state: p.state, handledBy: p.by, handledAt: new Date().toISOString(), handleNote: p.note?.trim(), itemId: p.itemId });
  if (demoActive()) {
    dSave(dLoad().map((x) => (x.id === r.id ? { ...x, ...patch } : x)));
  } else {
    await updateDoc(doc(firebase().db, "orgs", r.orgId, "reports", r.id), patch);
  }
  const what = p.state === "bulgu" ? "Bulguya çevirdi" : p.state === "cozuldu" ? "Çözüldü olarak kapattı" : "Risk değil dedi";
  void audit("bildirim", `${what}: “${r.text.slice(0, 80)}” (${r.place})${p.note ? ` · ${p.note}` : ""}`, r.siteId, r.orgId);
}

/* ---------------- QR kartları ---------------- */

function newToken(): string {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 18);
}

/** Yerin QR kartını getirir; yoksa (ya da yenile istenirse) oluşturur. */
export async function ensureQr(
  p: { orgId: string; siteId: string; orgName: string; siteName: string; segment: SegmentId; current?: string; renew?: boolean },
): Promise<string> {
  if (demoActive()) return `demo-${p.orgId}~${p.siteId}`;
  const { db } = firebase();
  if (p.current && !p.renew) {
    // Ad değiştiyse kartı güncel tut.
    await setDoc(doc(db, "qr", p.current), { orgId: p.orgId, siteId: p.siteId, orgName: p.orgName, siteName: p.siteName, segment: p.segment });
    return p.current;
  }
  const token = newToken();
  await setDoc(doc(db, "qr", token), { orgId: p.orgId, siteId: p.siteId, orgName: p.orgName, siteName: p.siteName, segment: p.segment });
  await updateDoc(doc(db, "orgs", p.orgId, "sites", p.siteId), { reportToken: token });
  if (p.current) await deleteDoc(doc(db, "qr", p.current)).catch(() => undefined);
  void audit("yer.qr", p.renew ? `QR kodunu yeniledi (eski afişler artık çalışmaz): ${p.siteName}` : `QR afişi oluşturdu: ${p.siteName}`, p.siteId, p.orgId);
  return token;
}

/** Herkese açık: QR anahtarından yer bilgisi. */
export async function readQr(token: string): Promise<QrCard | null> {
  if (token.startsWith("demo-")) {
    const [orgId, siteId] = token.slice(5).split("~");
    const { getRepo } = await import("./index");
    const [org, site] = await Promise.all([getRepo().getOrg(orgId), getRepo().getSite({ orgId, siteId })]);
    if (!org || !site) return null;
    return { token, orgId, siteId, orgName: org.name, siteName: site.name, segment: org.segment };
  }
  const s = await getDoc(doc(firebase().db, "qr", token));
  return s.exists() ? ({ ...(s.data() as Omit<QrCard, "token">), token }) : null;
}
