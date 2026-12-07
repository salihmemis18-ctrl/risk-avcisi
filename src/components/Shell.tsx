"use client";

import Link from "next/link";
import { can, DEMO_ROLES, ROLE_LABEL, type Action } from "@/core/permissions";
import type { Role } from "@/core/types";
import { getRepo } from "@/data";
import { useRole } from "./session";
import styles from "./shell.module.css";

type NavKey = "panel" | "saha" | "eylemler" | "rapor";

const NAV: { key: NavKey; href: string; label: string; need: Action }[] = [
  { key: "panel", href: "/panel", label: "Genel bakış", need: "panel.view" },
  { key: "saha", href: "/saha", label: "Saha taraması", need: "saha.answer" },
  { key: "eylemler", href: "/eylemler", label: "Eylemler", need: "panel.view" },
  { key: "rapor", href: "/rapor", label: "Rapor", need: "report.view" },
];

export default function Shell({
  active,
  children,
  onReset,
}: {
  active: NavKey;
  children: (role: Role) => React.ReactNode;
  onReset?: () => void;
}) {
  const [role, setRole] = useRole();
  const repo = getRepo();

  return (
    <div className={styles.layout}>
      <aside className={styles.aside}>
        <Link href="/" className="wordmark" style={{ fontSize: 22 }}>
          risk avcısı<span>.</span>
        </Link>
        <nav className={styles.nav} aria-label="Ana menü">
          {NAV.filter((n) => can(role, n.need)).map((n) =>
            n.key === active ? (
              <a key={n.key} aria-current="page">{n.label}</a>
            ) : (
              <Link key={n.key} href={n.href}>{n.label}</Link>
            ),
          )}
          <span className={styles.soon}>Nabız · yakında</span>
        </nav>
        <div className={styles.foot}>
          <label className={styles.role}>
            <span className="label">Rol (demo)</span>
            <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
              {DEMO_ROLES.map((r) => (
                <option key={r} value={r}>{ROLE_LABEL[r]}</option>
              ))}
            </select>
          </label>
          {repo.mode === "demo" && onReset && (
            <button type="button" className={styles.textBtn} onClick={onReset}>
              Demo verisini sıfırla
            </button>
          )}
        </div>
      </aside>
      <main className={styles.wrap}>{children(role)}</main>
    </div>
  );
}
