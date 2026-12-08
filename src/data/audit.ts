// İşlem kaydı: kim, neyi, ne zaman yaptı. Kayıtlar yalnızca eklenir; değiştirilemez, silinemez
// (kurumun tamamı silinirken kurucu hariç). Kayıt yazılamazsa asıl işlem engellenmez.

import { addDoc, collection, getDocs, limit, orderBy, query, serverTimestamp, Timestamp } from "firebase/firestore";
import type { Role, SegmentId } from "@/core/types";
import { firebase } from "./firebase-repo";
import { demoActive } from "./mode";

export type AuditAction =
  | "cevap" | "bulgu.ata" | "bulgu.basla" | "bulgu.kapat" | "bulgu.onaya" | "bulgu.onay" | "bulgu.geri"
  | "kanit" | "tarama.yeni" | "nabiz.basla" | "nabiz.bitir"
  | "ekip.davet" | "ekip.davet-iptal" | "ekip.degistir" | "ekip.cikar" | "ekip.katil"
  | "kurum.ad" | "yer.ad" | "yer.ekle" | "yer.konum" | "yer.qr" | "bildirim";

export interface AuditEntry {
  id: string;
  at: string;
  uid: string;
  name: string;
  role: Role;
  action: AuditAction;
  text: string;
  siteId?: string;
}

export interface Actor {
  uid: string;
  name: string;
  role: Role;
  orgId: string;
  segment: SegmentId;
}

let actor: Actor | null = null;
/** Oturum açılınca AuthProvider çağırır. */
export function setActor(a: Actor | null) {
  actor = a;
}
export const currentActor = () => actor;

const DEMO_KEY = "ra.demo.log.v1";

function demoLoad(): AuditEntry[] {
  try {
    return JSON.parse(window.localStorage.getItem(DEMO_KEY) ?? "[]") as AuditEntry[];
  } catch {
    return [];
  }
}

export async function audit(action: AuditAction, text: string, siteId?: string, orgId?: string): Promise<void> {
  const a = actor;
  const org = orgId ?? a?.orgId;
  if (!a || !org) return;
  const t = text.slice(0, 280);
  try {
    if (demoActive()) {
      const list = demoLoad();
      list.unshift({ id: `d${Date.now()}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString(), uid: a.uid, name: a.name, role: a.role, action, text: t, ...(siteId ? { siteId } : {}) });
      window.localStorage.setItem(DEMO_KEY, JSON.stringify(list.slice(0, 500)));
      return;
    }
    await addDoc(collection(firebase().db, "orgs", org, "log"), {
      at: serverTimestamp(),
      uid: a.uid,
      name: a.name,
      role: a.role,
      action,
      text: t,
      ...(siteId ? { siteId } : {}),
    });
  } catch {
    /* kayıt yazılamadı; asıl işlem sürsün */
  }
}

export async function listAudit(orgId: string, max = 300): Promise<AuditEntry[]> {
  if (demoActive()) return demoLoad().slice(0, max);
  const snap = await getDocs(query(collection(firebase().db, "orgs", orgId, "log"), orderBy("at", "desc"), limit(max)));
  return snap.docs.map((d) => {
    const x = d.data();
    return {
      id: d.id,
      at: x.at instanceof Timestamp ? x.at.toDate().toISOString() : new Date().toISOString(),
      uid: x.uid,
      name: x.name,
      role: x.role,
      action: x.action,
      text: x.text,
      ...(x.siteId ? { siteId: x.siteId } : {}),
    } as AuditEntry;
  });
}

export const ACTION_LABEL: Record<AuditAction, string> = {
  cevap: "Tarama",
  "bulgu.ata": "Sorumlu atama",
  "bulgu.basla": "İşe başlama",
  "bulgu.kapat": "Kapatma",
  "bulgu.onaya": "Onaya gönderme",
  "bulgu.onay": "Onay",
  "bulgu.geri": "Geri gönderme",
  kanit: "Tatbikat / test",
  "tarama.yeni": "Yeni tarama",
  "nabiz.basla": "Nabız başladı",
  "nabiz.bitir": "Nabız bitti",
  "ekip.davet": "Davet",
  "ekip.davet-iptal": "Davet iptali",
  "ekip.degistir": "Yetki değişikliği",
  "ekip.cikar": "Ekipten çıkarma",
  "ekip.katil": "Ekibe katılma",
  "kurum.ad": "Ayar",
  "yer.ad": "Ayar",
  "yer.ekle": "Yer ekleme",
  "yer.konum": "Konum tehlikesi",
  "yer.qr": "QR afişi",
  bildirim: "Risk bildirimi",
};

/** İşlem gruplarına göre süzgeç. */
export const ACTION_GROUPS: { id: string; label: string; actions: AuditAction[] }[] = [
  { id: "bulgu", label: "Bulgular", actions: ["bildirim", "bulgu.ata", "bulgu.basla", "bulgu.kapat", "bulgu.onaya", "bulgu.onay", "bulgu.geri"] },
  { id: "tarama", label: "Tarama", actions: ["cevap", "tarama.yeni", "kanit", "yer.konum"] },
  { id: "nabiz", label: "Nabız", actions: ["nabiz.basla", "nabiz.bitir"] },
  { id: "ekip", label: "Ekip ve ayarlar", actions: ["ekip.davet", "ekip.davet-iptal", "ekip.degistir", "ekip.cikar", "ekip.katil", "kurum.ad", "yer.ad", "yer.ekle", "yer.qr"] },
];
