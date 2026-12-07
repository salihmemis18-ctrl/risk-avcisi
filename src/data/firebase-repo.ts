// Firebase deposu.
// Firestore yolu:
//   users/{uid}                                     { orgId, email, name }  hangi kuruma ait
//   orgs/{orgId}                                    { name, segment, ownerUid }
//   orgs/{orgId}/members/{uid}                      { role, siteIds, name, email }
//   orgs/{orgId}/sites/{siteId}
//   orgs/{orgId}/sites/{siteId}/meta/evidence
//   orgs/{orgId}/sites/{siteId}/findings/{itemId}   bulgu takip kaydı
//   orgs/{orgId}/sites/{siteId}/assessments/{aid}
//   orgs/{orgId}/sites/{siteId}/assessments/{aid}/answers/{itemId}
// Cevaplar ayrı belgelerdir: iki değerlendirici aynı anda çalışsa da birbirinin cevabını ezmez.
// Çevrimdışı: Firestore kalıcı önbelleği açık; sahada internet yokken yazılanlar sırada bekler.

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  initializeFirestore,
  limit,
  orderBy,
  persistentLocalCache,
  persistentMultipleTabManager,
  query,
  setDoc,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import type { Answer, Assessment, FindingRecord, Org, Role, SegmentId, Site, SiteEvidence } from "@/core/types";
import type { Repo, SiteRef } from "./repo";
import { emptyAssessment, sampleSchool } from "./seed";

export function firebaseConfigured(): boolean {
  return !!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
}

let app: FirebaseApp | undefined;
let db: Firestore | undefined;
let auth: Auth | undefined;

export function firebase() {
  if (!app) {
    app =
      getApps()[0] ??
      initializeApp({
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      });
    db =
      typeof window === "undefined"
        ? initializeFirestore(app, {})
        : initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
    auth = getAuth(app);
  }
  return { app: app!, db: db!, auth: auth! };
}

const sitePath = ({ orgId, siteId }: SiteRef) => `orgs/${orgId}/sites/${siteId}`;

export function createFirebaseRepo(): Repo {
  const { db } = firebase();
  return {
    mode: "firebase",
    async getOrg(orgId) {
      const s = await getDoc(doc(db, "orgs", orgId));
      return s.exists() ? ({ ...s.data(), id: s.id } as Org) : null;
    },
    async listSites(orgId) {
      const s = await getDocs(collection(db, "orgs", orgId, "sites"));
      return s.docs
        .map((d) => ({ ...d.data(), id: d.id, orgId }) as Site)
        .sort((a, b) => a.name.localeCompare(b.name, "tr"));
    },
    async getSite(ref) {
      const s = await getDoc(doc(db, sitePath(ref)));
      return s.exists() ? ({ ...s.data(), id: s.id, orgId: ref.orgId } as Site) : null;
    },
    async latestAssessment(ref) {
      const q = query(collection(db, sitePath(ref), "assessments"), orderBy("startedAt", "desc"), limit(1));
      const s = await getDocs(q);
      const head = s.docs[0];
      if (!head) return null;
      const answersSnap = await getDocs(collection(head.ref, "answers"));
      const answers: Record<string, Answer> = {};
      answersSnap.forEach((d) => (answers[d.id] = d.data() as Answer));
      return { ...(head.data() as Omit<Assessment, "id" | "answers">), id: head.id, answers };
    },
    async createAssessment(ref, segment, assessorId) {
      const r = doc(collection(db, sitePath(ref), "assessments"));
      const { answers: _a, ...data } = emptyAssessment(ref.orgId, ref.siteId, segment, assessorId);
      await setDoc(r, data);
      return { ...data, id: r.id, answers: {} };
    },
    async saveAnswer(a, answer) {
      const ref = doc(db, sitePath(a), "assessments", a.id, "answers", answer.itemId);
      // Çevrimdışıyken bu söz hemen dönmez; arayüz beklemeden ilerler, Firestore sırayla gönderir.
      void setDoc(ref, answer);
    },
    async getEvidence(ref) {
      const s = await getDoc(doc(db, sitePath(ref), "meta", "evidence"));
      return (s.data() as SiteEvidence) ?? {};
    },
    async setEvidence(ref, ev) {
      await setDoc(doc(db, sitePath(ref), "meta", "evidence"), ev, { merge: true });
    },
    async getFindingRecords(ref) {
      const s = await getDocs(collection(db, sitePath(ref), "findings"));
      const out: Record<string, FindingRecord> = {};
      s.forEach((d) => (out[d.id] = d.data() as FindingRecord));
      return out;
    },
    async setFindingRecord(ref, itemId, rec) {
      // Firestore tanımsız alan kabul etmez.
      const clean = Object.fromEntries(Object.entries(rec).filter(([, v]) => v !== undefined));
      await setDoc(doc(db, sitePath(ref), "findings", itemId), clean);
    },
  };
}

// ---- Üyelik ve kurulum -------------------------------------------------

export interface Membership {
  uid: string;
  orgId: string;
  role: Role;
  siteIds: string[];
  /** Kurumu kuran kişi. Kendi kurumunda değerlendirici yetkisi de vardır. */
  owner: boolean;
  name: string;
  email: string;
}

/** Oturumdaki kullanıcının kurum üyeliği. Kurumu yoksa null. */
export async function loadMembership(uid: string, email: string): Promise<Membership | null> {
  const { db } = firebase();
  const u = await getDoc(doc(db, "users", uid));
  const orgId = u.data()?.orgId as string | undefined;
  if (!orgId) return null;
  const [m, o] = await Promise.all([getDoc(doc(db, "orgs", orgId, "members", uid)), getDoc(doc(db, "orgs", orgId))]);
  if (!m.exists() || !o.exists()) return null;
  const md = m.data();
  return {
    uid,
    orgId,
    role: md.role as Role,
    siteIds: (md.siteIds as string[]) ?? [],
    owner: o.data().ownerUid === uid,
    name: (md.name as string) ?? email,
    email,
  };
}

/** Yeni kurum: kurucu, kurum yöneticisi olur. Tek seferde (batch) yazılır. */
export async function createOrg(p: {
  uid: string;
  email: string;
  name: string;
  orgName: string;
  segment: SegmentId;
  firstSite?: string;
}): Promise<string> {
  const { db } = firebase();
  const orgRef = doc(collection(db, "orgs"));
  const batch = writeBatch(db);
  batch.set(orgRef, { name: p.orgName, segment: p.segment, ownerUid: p.uid, createdAt: new Date().toISOString() });
  batch.set(doc(db, "orgs", orgRef.id, "members", p.uid), { role: "org_admin", siteIds: [], name: p.name, email: p.email });
  batch.set(doc(db, "users", p.uid), { orgId: orgRef.id, email: p.email, name: p.name });
  await batch.commit();
  if (p.firstSite) await addSite(orgRef.id, p.firstSite, p.segment, p.uid);
  return orgRef.id;
}

/** Kampüs ekler ve boş saha taraması açar. */
export async function addSite(orgId: string, name: string, segment: SegmentId, uid: string): Promise<string> {
  const { db } = firebase();
  const siteRef = doc(collection(db, "orgs", orgId, "sites"));
  await setDoc(siteRef, { name });
  await createFirebaseRepo().createAssessment({ orgId, siteId: siteRef.id }, segment, uid);
  return siteRef.id;
}

/** Kurumu örnek okul verisiyle doldurur (3 kampüs). Gösterim ve deneme için. */
export async function seedSampleSchool(orgId: string, uid: string): Promise<void> {
  const { db } = firebase();
  for (const s of sampleSchool(uid)) {
    const siteRef = doc(collection(db, "orgs", orgId, "sites"));
    await setDoc(siteRef, s.site);
    const aRef = doc(collection(siteRef, "assessments"));
    await setDoc(aRef, { orgId, siteId: siteRef.id, segment: "okul", assessorId: uid, startedAt: "2026-11-30T08:00:00Z" });
    const batch = writeBatch(db);
    for (const ans of Object.values(s.answers)) batch.set(doc(aRef, "answers", ans.itemId), ans);
    batch.set(doc(siteRef, "meta", "evidence"), s.evidence);
    for (const [itemId, rec] of Object.entries(s.findings)) batch.set(doc(siteRef, "findings", itemId), rec);
    await batch.commit();
  }
}
