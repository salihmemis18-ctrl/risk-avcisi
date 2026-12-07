// Ekip: davet, üyelik, rol ve kampüs atama.
//
// Firestore:
//   invites/{email}                 { orgId, orgName, role, siteIds, classes, invitedBy, invitedByName, createdAt }
//   orgs/{orgId}/members/{uid}      { role, siteIds, classes, name, email }
// Davet e-postaya bağlıdır. Davetli kişi o e-postayla hesap açıp e-postasını doğrulayınca kuruma katılır.

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import type { Role } from "@/core/types";
import { firebase } from "./firebase-repo";
import { audit } from "./audit";
import type { Role as AuditRole } from "@/core/types";

const roleWord = (r: AuditRole) => ({ org_admin: "yönetici", site_admin: "sorumlu", assessor: "değerlendirici", staff: "çalışan", guardian: "yakın", platform_admin: "platform" } as Record<AuditRole, string>)[r] ?? r;

export interface Member {
  uid: string;
  role: Role;
  siteIds: string[];
  classes: string[];
  name: string;
  email: string;
}

export interface Invite {
  email: string;
  orgId: string;
  orgName: string;
  role: Role;
  siteIds: string[];
  classes: string[];
  invitedBy: string;
  invitedByName: string;
  createdAt: string;
}

export const normEmail = (e: string) => e.trim().toLocaleLowerCase("en-US");

export async function listMembers(orgId: string): Promise<Member[]> {
  const { db } = firebase();
  const s = await getDocs(collection(db, "orgs", orgId, "members"));
  return s.docs
    .map((d) => {
      const x = d.data() as Partial<Member>;
      return { ...x, siteIds: x.siteIds ?? [], classes: x.classes ?? [], uid: d.id } as Member;
    })
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));
}

export async function listInvites(orgId: string): Promise<Invite[]> {
  const { db } = firebase();
  const s = await getDocs(query(collection(db, "invites"), where("orgId", "==", orgId)));
  return s.docs.map((d) => ({ ...(d.data() as Omit<Invite, "email">), email: d.id }));
}

export async function createInvite(inv: Omit<Invite, "createdAt">): Promise<void> {
  const { db } = firebase();
  const email = normEmail(inv.email);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("E-posta adresi geçersiz.");
  const existing = await getDoc(doc(db, "invites", email)).catch(() => null);
  if (existing?.exists() && existing.data().orgId !== inv.orgId)
    throw new Error("Bu e-postaya başka bir kurumdan bekleyen davet var.");
  const { email: _e, ...rest } = inv;
  await setDoc(doc(db, "invites", email), { ...rest, createdAt: new Date().toISOString() });
  void audit("ekip.davet", `Davet gönderdi: ${email} (${roleWord(inv.role)})`, undefined, inv.orgId);
}

export async function cancelInvite(email: string): Promise<void> {
  await deleteDoc(doc(firebase().db, "invites", normEmail(email)));
  void audit("ekip.davet-iptal", `Daveti iptal etti: ${normEmail(email)}`);
}

/** Oturumdaki kullanıcıya bekleyen davet var mı? */
export async function myInvite(email: string): Promise<Invite | null> {
  const s = await getDoc(doc(firebase().db, "invites", normEmail(email)));
  return s.exists() ? ({ ...(s.data() as Omit<Invite, "email">), email: s.id }) : null;
}

/** Daveti kabul et: üyelik + kullanıcı belgesi yazılır, davet silinir (tek toplu yazım). */
export async function acceptInvite(inv: Invite, uid: string, name: string, email: string): Promise<void> {
  const { db } = firebase();
  const batch = writeBatch(db);
  batch.set(doc(db, "orgs", inv.orgId, "members", uid), {
    role: inv.role,
    siteIds: inv.siteIds,
    classes: inv.classes,
    name,
    email: normEmail(email),
  });
  batch.set(doc(db, "users", uid), { orgId: inv.orgId, email: normEmail(email), name });
  batch.delete(doc(db, "invites", normEmail(email)));
  await batch.commit();
  void audit("ekip.katil", `Ekibe katıldı (${roleWord(inv.role)})`, undefined, inv.orgId);
}

export async function updateMember(orgId: string, uid: string, patch: Partial<Pick<Member, "role" | "siteIds" | "classes">>) {
  await updateDoc(doc(firebase().db, "orgs", orgId, "members", uid), patch);
  const who = await getDoc(doc(firebase().db, "orgs", orgId, "members", uid)).then((d) => d.data()?.name as string | undefined).catch(() => undefined);
  const what = [patch.role ? `rolü ${roleWord(patch.role)}` : "", patch.siteIds ? `yer yetkisi (${patch.siteIds.length})` : "", patch.classes ? `birimler: ${patch.classes.join(", ")}` : ""].filter(Boolean).join(", ");
  void audit("ekip.degistir", `${who ?? "Bir üyenin"} yetkisini değiştirdi${what ? `: ${what}` : ""}`, undefined, orgId);
}

export async function removeMember(orgId: string, uid: string) {
  const who = await getDoc(doc(firebase().db, "orgs", orgId, "members", uid)).then((d) => d.data()?.name as string | undefined).catch(() => undefined);
  await deleteDoc(doc(firebase().db, "orgs", orgId, "members", uid));
  void audit("ekip.cikar", `Ekipten çıkardı: ${who ?? uid}`, undefined, orgId);
}

/** Kullanıcının kendi adını değiştirmesi. */
export async function renameSelf(orgId: string, uid: string, name: string) {
  const { db } = firebase();
  const batch = writeBatch(db);
  batch.update(doc(db, "orgs", orgId, "members", uid), { name });
  batch.update(doc(db, "users", uid), { name });
  await batch.commit();
}

/** Hesap silme öncesi: kullanıcının kurum kaydını kaldırır. Kurucu için çağrılmaz. */
export async function leaveOrg(orgId: string, uid: string) {
  const { db } = firebase();
  const batch = writeBatch(db);
  batch.delete(doc(db, "orgs", orgId, "members", uid));
  batch.delete(doc(db, "users", uid));
  await batch.commit();
}

export async function renameOrg(orgId: string, name: string) {
  await updateDoc(doc(firebase().db, "orgs", orgId), { name });
  void audit("kurum.ad", `Kurum adını “${name}” yaptı`, undefined, orgId);
}

export async function renameSite(orgId: string, siteId: string, name: string) {
  await updateDoc(doc(firebase().db, "orgs", orgId, "sites", siteId), { name });
  void audit("yer.ad", `Yer adını “${name}” yaptı`, siteId, orgId);
}

/** Kampüsün konumu ve tehlike profili. */
export async function saveSiteHazards(
  orgId: string,
  siteId: string,
  p: { province?: string; district?: string; hazards: import("@/core/types").SiteHazards },
) {
  const clean = (o: object): Record<string, unknown> =>
    Object.fromEntries(
      Object.entries(o)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, v && typeof v === "object" && !Array.isArray(v) ? clean(v) : v]),
    );
  await updateDoc(doc(firebase().db, "orgs", orgId, "sites", siteId), clean(p));
  void audit("yer.konum", `Konum tehlikesini güncelledi${p.district || p.province ? `: ${[p.district, p.province].filter(Boolean).join(", ")}` : ""}${p.hazards.pga475 !== undefined ? ` · PGA ${p.hazards.pga475} g` : ""}`, siteId, orgId);
}
