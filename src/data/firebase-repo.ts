// Firebase deposu.
// Firestore yolu:
//   orgs/{orgId}
//   orgs/{orgId}/members/{uid}                     { role, siteIds? }
//   orgs/{orgId}/sites/{siteId}
//   orgs/{orgId}/sites/{siteId}/meta/evidence
//   orgs/{orgId}/sites/{siteId}/findings/{itemId}   bulgu takip kaydı
//   orgs/{orgId}/sites/{siteId}/assessments/{aid}
//   orgs/{orgId}/sites/{siteId}/assessments/{aid}/answers/{itemId}
// Cevaplar ayrı belgelerdir: iki değerlendirici aynı anda çalışsa da birbirinin cevabını ezmez.
// Çevrimdışı: Firestore kalıcı önbelleği açık; sahada internet yokken yazılanlar sırada bekler.

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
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
  type Firestore,
} from "firebase/firestore";
import type { Answer, Assessment, FindingRecord, Org, Site, SiteEvidence } from "@/core/types";
import type { Repo, SiteRef } from "./repo";

export function firebaseConfigured(): boolean {
  return !!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
}

let app: FirebaseApp | undefined;
let db: Firestore | undefined;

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
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  }
  return { app: app!, db: db! };
}

const sitePath = ({ orgId, siteId }: SiteRef) => `orgs/${orgId}/sites/${siteId}`;

export function createFirebaseRepo(): Repo {
  const { db } = firebase();
  return {
    mode: "firebase",
    async getOrg(orgId) {
      const s = await getDoc(doc(db, "orgs", orgId));
      return s.exists() ? ({ id: s.id, ...s.data() } as Org) : null;
    },
    async listSites(orgId) {
      const s = await getDocs(collection(db, "orgs", orgId, "sites"));
      return s.docs.map((d) => ({ id: d.id, orgId, ...d.data() }) as Site);
    },
    async getSite(ref) {
      const s = await getDoc(doc(db, sitePath(ref)));
      return s.exists() ? ({ id: s.id, orgId: ref.orgId, ...s.data() } as Site) : null;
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
      await setDoc(doc(db, sitePath(ref), "findings", itemId), rec);
    },
  };
}
