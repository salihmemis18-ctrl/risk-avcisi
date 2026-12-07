"use client";

// Oturum ve kurum üyeliği.
// Sıra: giriş yok → /giris · kurumu yok ama daveti var → (e-posta doğrulanınca) daveti kabul et
//       · kurumu da daveti de yok → /kurulum · üyeliği var → hazır.
// Demo modunda (Firebase ayarı yoksa) giriş yoktur; rol, demo seçicisinden gelir.

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut as fbSignOut, type User } from "firebase/auth";
import { can, type Action } from "@/core/permissions";
import type { Role } from "@/core/types";
import { firebase, firebaseConfigured, loadMembership, type Membership } from "@/data/firebase-repo";
import { acceptInvite, myInvite, type Invite } from "@/data/team";
import { DEMO_REF } from "@/data";
import { demoActive } from "@/data/mode";
import { DEMO_USER, useRole } from "./session";

export type Status = "loading" | "signedOut" | "verify" | "noOrg" | "ready" | "error";

interface AuthState {
  status: Status;
  demo: boolean;
  membership: Membership | null;
  /** E-posta doğrulaması beklenen davet. */
  invite: Invite | null;
  error: string | null;
  email: string | null;
  uid: string | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
  setDemoRole: (r: Role) => void;
}

const Ctx = createContext<AuthState | null>(null);

function withTimeout<T>(p: Promise<T>, ms = 12_000): Promise<T> {
  return Promise.race([p, new Promise<never>((_, reject) => setTimeout(() => reject({ code: "timeout" }), ms))]);
}

function explain(e: unknown): string {
  const code = (e as { code?: string })?.code ?? "";
  if (code === "permission-denied")
    return "Giriş başarılı ama veritabanı erişime izin vermedi. Güvenlik kuralları güncel olmayabilir.";
  if (["timeout", "unavailable", "not-found", "failed-precondition"].includes(code))
    return "Giriş başarılı ama veritabanına bağlanılamadı. İnternet bağlantını kontrol et.";
  return `Hesap bilgisi okunamadı (${code || "bilinmeyen hata"}).`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Demo modu tarayıcıda belirlenir (canlı sitede de "Demoyu incele" ile açılır).
  const [demo, setDemo] = useState(!firebaseConfigured());
  const [modeKnown, setModeKnown] = useState(!firebaseConfigured());
  const [demoRole, setDemoRole] = useRole();
  const [status, setStatus] = useState<Status>(demo ? "ready" : "loading");
  useEffect(() => {
    if (demoActive()) {
      setDemo(true);
      setStatus("ready");
    }
    setModeKnown(true);
  }, []);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [invite, setInvite] = useState<Invite | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resolve = useCallback(async (u: User | null) => {
    if (!u) {
      setMembership(null);
      setInvite(null);
      setStatus("signedOut");
      return;
    }
    setStatus("loading");
    setError(null);
    try {
      const email = u.email ?? "";
      let m = await withTimeout(loadMembership(u.uid, email));
      if (!m && email) {
        const inv = await withTimeout(myInvite(email)).catch(() => null);
        if (inv) {
          setInvite(inv);
          if (!u.emailVerified) {
            setStatus("verify");
            return;
          }
          await u.getIdToken(true); // e-posta doğrulaması token'a işlensin
          await withTimeout(acceptInvite(inv, u.uid, u.displayName || email, email));
          setInvite(null);
          m = await withTimeout(loadMembership(u.uid, email));
        }
      }
      setMembership(m);
      setStatus(m ? "ready" : "noOrg");
    } catch (e) {
      setMembership(null);
      setError(explain(e));
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    if (!modeKnown || demo) return;
    const { auth } = firebase();
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      void resolve(u);
    });
  }, [modeKnown, demo, resolve]);

  const demoMembership: Membership = {
    uid: `demo-${demoRole}`,
    orgId: DEMO_REF.orgId,
    role: demoRole,
    siteIds: ["kadikoy", "atasehir", "beylikduzu"],
    owner: false,
    name: DEMO_USER[demoRole],
    email: "demo",
    classes: ["3-B"],
    orgName: "Örnek Koleji",
    segment: "okul",
  };

  const value: AuthState = {
    status,
    demo,
    membership: demo ? demoMembership : membership,
    invite,
    error,
    email: demo ? null : (user?.email ?? null),
    uid: demo ? `demo-${demoRole}` : (user?.uid ?? null),
    refresh: async () => {
      if (demo) return;
      const u = firebase().auth.currentUser;
      if (u) await u.reload();
      await resolve(firebase().auth.currentUser);
    },
    signOut: async () => {
      if (!demo) await fbSignOut(firebase().auth);
    },
    setDemoRole,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error("AuthProvider eksik");
  return v;
}

/** Rol yetkisi + kurucu ayrıcalığı (kurucu kendi kurumunda saha taraması da yapabilir). */
export function allowed(m: Membership | null, action: Action): boolean {
  if (!m) return false;
  if (m.owner && action === "saha.answer") return true;
  return can(m.role, action);
}
