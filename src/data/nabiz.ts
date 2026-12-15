// Nabız: deprem anı / tatbikat yoklaması. Canlı (onSnapshot) dinlenir.
//
// Firestore:
//   orgs/{orgId}/nabiz/{eventId}                      NabizEvent
//   orgs/{orgId}/nabiz/{eventId}/responses/{uid}      NabizResponse
//   orgs/{orgId}/nabiz/{eventId}/classes/{siteId__sınıf}  ClassReport

import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import type { ClassReport, NabizEvent, NabizKind, NabizResponse, NabizStatus, Role } from "@/core/types";
import { firebase } from "./firebase-repo";
import { demoActive } from "./mode";
import { audit } from "./audit";
import * as demo from "./nabiz-demo";

const evCol = (orgId: string) => collection(firebase().db, "orgs", orgId, "nabiz");

/** Etkin olayları canlı dinler. */
export function watchActive(orgId: string, cb: (events: NabizEvent[]) => void, onError?: (e: Error) => void): Unsubscribe {
  if (demoActive()) return demo.watchActive(orgId, cb);
  return onSnapshot(
    query(evCol(orgId), where("active", "==", true)),
    (s) => cb(s.docs.map((d) => ({ ...(d.data() as Omit<NabizEvent, "id">), id: d.id }))),
    (e) => onError?.(e),
  );
}

/** Son olaylar (geçmiş). */
export function watchRecent(orgId: string, cb: (events: NabizEvent[]) => void): Unsubscribe {
  if (demoActive()) return demo.watchRecent(orgId, cb);
  return onSnapshot(query(evCol(orgId), orderBy("startedAt", "desc"), limit(10)), (s) =>
    cb(s.docs.map((d) => ({ ...(d.data() as Omit<NabizEvent, "id">), id: d.id }))),
  );
}

export function watchResponses(orgId: string, eventId: string, cb: (r: NabizResponse[]) => void): Unsubscribe {
  if (demoActive()) return demo.watchResponses(orgId, eventId, cb);
  return onSnapshot(collection(firebase().db, "orgs", orgId, "nabiz", eventId, "responses"), (s) =>
    cb(s.docs.map((d) => ({ ...(d.data() as Omit<NabizResponse, "uid">), uid: d.id }))),
  );
}

/** Yalnızca kendi cevabını izler (veli ve çalışan herkesin listesini okuyamaz). */
export function watchMine(orgId: string, eventId: string, uid: string, cb: (r: NabizResponse | null) => void): Unsubscribe {
  if (demoActive()) return demo.watchMine(orgId, eventId, uid, cb);
  return onSnapshot(
    doc(firebase().db, "orgs", orgId, "nabiz", eventId, "responses", uid),
    (d) => cb(d.exists() ? ({ ...(d.data() as Omit<NabizResponse, "uid">), uid: d.id }) : null),
    () => cb(null),
  );
}

export function watchClasses(orgId: string, eventId: string, cb: (r: ClassReport[]) => void): Unsubscribe {
  if (demoActive()) return demo.watchClasses(orgId, eventId, cb);
  return onSnapshot(collection(firebase().db, "orgs", orgId, "nabiz", eventId, "classes"), (s) =>
    cb(s.docs.map((d) => ({ ...(d.data() as Omit<ClassReport, "id">), id: d.id }))),
  );
}

export async function startEvent(
  orgId: string,
  p: { kind: NabizKind; title: string; siteIds: string[]; uid: string; name: string },
): Promise<string> {
  if (demoActive()) {
    void audit("nabiz.basla", `${p.kind === "tatbikat" ? "Tatbikat" : "Olay"} başlattı: ${p.title}`, undefined, orgId);
    return demo.startEvent(orgId, p);
  }
  const ref = doc(evCol(orgId));
  const ev: Omit<NabizEvent, "id"> = {
    kind: p.kind,
    title: p.title,
    siteIds: p.siteIds,
    startedAt: new Date().toISOString(),
    startedBy: p.uid,
    startedByName: p.name,
    active: true,
  };
  await setDoc(ref, ev);
  void audit("nabiz.basla", `${p.kind === "tatbikat" ? "Tatbikat" : "Olay"} başlattı: ${p.title}`, undefined, orgId);
  return ref.id;
}

export async function endEvent(orgId: string, eventId: string) {
  void audit("nabiz.bitir", "Nabız olayını bitirdi", undefined, orgId);
  if (demoActive()) return demo.endEvent(orgId, eventId);
  await updateDoc(doc(evCol(orgId), eventId), { active: false, endedAt: new Date().toISOString() });
}

export async function respond(
  orgId: string,
  eventId: string,
  p: { uid: string; name: string; role: Role; status: NabizStatus; note?: string; siteIds: string[]; place?: string; needs?: string[] },
) {
  if (demoActive()) return demo.respond(orgId, eventId, p);
  const r: Omit<NabizResponse, "uid"> = {
    name: p.name,
    role: p.role,
    status: p.status,
    at: new Date().toISOString(),
    siteIds: p.siteIds,
    ...(p.note ? { note: p.note.slice(0, 300) } : {}),
    ...(p.place ? { place: p.place.slice(0, 60) } : {}),
    ...(p.needs?.length ? { needs: p.needs.slice(0, 6).map((x) => x.slice(0, 40)) } : {}),
  };
  // Çevrimdışıyken de sıraya alınır; arayüz beklemez. Sunucu reddederse çağıran haberdar olur.
  return setDoc(doc(firebase().db, "orgs", orgId, "nabiz", eventId, "responses", p.uid), r);
}

export async function reportClass(orgId: string, eventId: string, r: Omit<ClassReport, "id" | "at">) {
  if (demoActive()) return demo.reportClass(orgId, eventId, r);
  const id = `${r.siteId}__${r.className}`.replace(/[\/\s]+/g, "_");
  return setDoc(doc(firebase().db, "orgs", orgId, "nabiz", eventId, "classes", id), {
    ...Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined)),
    at: new Date().toISOString(),
  });
}

export const STATUS_LABEL: Record<NabizStatus, string> = {
  guvende: "Güvende",
  yardim: "Yardım lazım",
  mahsur: "Mahsur kaldı",
};

export interface RosterPerson {
  uid: string;
  name: string;
  role: Role;
  siteIds: string[];
  classes: string[];
}

/** Nabız'a cevap vermesi beklenen kişiler (veliler hariç). Yalnızca yöneticiler okuyabilir. */
export async function listRoster(orgId: string): Promise<RosterPerson[]> {
  if (demoActive()) return demo.roster(orgId);
  const { listMembers } = await import("./team");
  return (await listMembers(orgId)).filter((x) => x.role !== "guardian").map(({ uid, name, role, siteIds, classes }) => ({ uid, name, role, siteIds, classes }));
}
