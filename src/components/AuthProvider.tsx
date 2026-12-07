"use client";

// Oturum ve kurum üyeliği.
// Demo modunda (Firebase ayarı yoksa) giriş yoktur; rol, demo seçicisinden gelir.

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut as fbSignOut } from "firebase/auth";
import { can, type Action } from "@/core/permissions";
import type { Role } from "@/core/types";
import { firebase, firebaseConfigured, loadMembership, type Membership } from "@/data/firebase-repo";
import { DEMO_REF } from "@/data";
import { useRole } from "./session";

type Status = "loading" | "signedOut" | "noOrg" | "ready" | "error";

interface AuthState {
  status: Status;
  demo: boolean;
  membership: Membership | null;
  /** Veritabanına ulaşılamazsa kullanıcıya gösterilecek açıklama. */
  error: string | null;
  email: string | null;
  uid: string | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
  setDemoRole: (r: Role) => void;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const demo = !firebaseConfigured();
  const [demoRole, setDemoRole] = useRole();
  const [status, setStatus] = useState<Status>(demo ? "ready" : "loading");
  const [membership, setMembership] = useState<Membership | null>(null);
  const [user, setUser] = useState<{ uid: string; email: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resolve = useCallback(async (u: { uid: string; email: string } | null) => {
    if (!u) {
      setMembership(null);
      setStatus("signedOut");
      return;
    }
    setStatus("loading");
    setError(null);
    try {
      // Veritabanı yoksa Firestore cevap vermeden bekler; 12 saniyede keseriz.
      const m = await Promise.race([
        loadMembership(u.uid, u.email),
        new Promise<never>((_, reject) => setTimeout(() => reject({ code: "timeout" }), 12_000)),
      ]);
      setMembership(m);
      setStatus(m ? "ready" : "noOrg");
    } catch (e) {
      const code = (e as { code?: string })?.code ?? "";
      setMembership(null);
      setError(
        code === "permission-denied"
          ? "Giriş başarılı ama veritabanı erişime izin vermedi. Firestore güvenlik kuralları henüz yayınlanmamış olabilir."
          : code === "timeout" || code === "unavailable" || code === "not-found" || code === "failed-precondition"
            ? "Giriş başarılı ama veritabanına bağlanılamadı. Firestore veritabanı henüz oluşturulmamış olabilir ya da internet bağlantısı yok."
            : `Giriş başarılı ama hesap bilgisi okunamadı (${code || "bilinmeyen hata"}).`,
      );
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    if (demo) return;
    const { auth } = firebase();
    return onAuthStateChanged(auth, (u) => {
      const next = u ? { uid: u.uid, email: u.email ?? "" } : null;
      setUser(next);
      void resolve(next);
    });
  }, [demo, resolve]);

  const demoMembership: Membership = {
    uid: "demo-assessor",
    orgId: DEMO_REF.orgId,
    role: demoRole,
    siteIds: [],
    owner: false,
    name: "Demo",
    email: "demo",
  };

  const value: AuthState = {
    status,
    demo,
    membership: demo ? demoMembership : membership,
    error,
    email: demo ? null : user?.email ?? null,
    uid: demo ? "demo-assessor" : user?.uid ?? null,
    refresh: async () => {
      if (!demo) await resolve(user);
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
