"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { DEMO_ROLES, ROLE_LABEL, type Action } from "@/core/permissions";
import type { Role } from "@/core/types";
import type { Membership } from "@/data/firebase-repo";
import { getRepo } from "@/data";
import { allowed, useAuth } from "./AuthProvider";
import styles from "./shell.module.css";

type NavKey = "panel" | "saha" | "eylemler" | "rapor";

const NAV: { key: NavKey; href: string; label: string; need: Action }[] = [
  { key: "panel", href: "/panel", label: "Genel bakış", need: "panel.view" },
  { key: "saha", href: "/saha", label: "Saha taraması", need: "saha.answer" },
  { key: "eylemler", href: "/eylemler", label: "Eylemler", need: "panel.view" },
  { key: "rapor", href: "/rapor", label: "Rapor", need: "report.view" },
];

/** Oturum yoksa girişe, kurumu yoksa kuruluma yönlendirir. */
export function useGuard(): Membership | null {
  const { status, membership } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (status === "signedOut" || status === "error") router.replace("/giris");
    if (status === "noOrg") router.replace("/kurulum");
  }, [status, router]);
  return status === "ready" ? membership : null;
}

export default function Shell({
  active,
  children,
  onReset,
}: {
  active: NavKey;
  children: (m: Membership) => React.ReactNode;
  onReset?: () => void;
}) {
  const auth = useAuth();
  const m = useGuard();

  return (
    <div className={styles.layout}>
      <aside className={styles.aside}>
        <Link href="/" className="wordmark" style={{ fontSize: 22 }}>
          risk avcısı<span>.</span>
        </Link>
        <nav className={styles.nav} aria-label="Ana menü">
          {NAV.filter((n) => allowed(m, n.need)).map((n) =>
            n.key === active ? (
              <a key={n.key} aria-current="page">{n.label}</a>
            ) : (
              <Link key={n.key} href={n.href}>{n.label}</Link>
            ),
          )}
          <span className={styles.soon}>Nabız · yakında</span>
        </nav>
        <div className={styles.foot}>
          {auth.demo ? (
            <>
              <label className={styles.role}>
                <span className="label">Rol (demo)</span>
                <select value={m?.role} onChange={(e) => auth.setDemoRole(e.target.value as Role)}>
                  {DEMO_ROLES.map((r) => (
                    <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                  ))}
                </select>
              </label>
              {getRepo().mode === "demo" && onReset && (
                <button type="button" className={styles.textBtn} onClick={onReset}>Demo verisini sıfırla</button>
              )}
            </>
          ) : (
            m && (
              <div className={styles.user}>
                <span className="label">{ROLE_LABEL[m.role]}{m.owner ? " · kurucu" : ""}</span>
                <span className={styles.email}>{m.name}</span>
                <button type="button" className={styles.textBtn} onClick={() => void auth.signOut()}>Çıkış yap</button>
              </div>
            )
          )}
        </div>
      </aside>
      <main className={styles.wrap}>{m ? children(m) : <p className="muted">Yükleniyor…</p>}</main>
    </div>
  );
}
