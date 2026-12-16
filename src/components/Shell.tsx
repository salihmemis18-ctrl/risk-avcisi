"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DEMO_ROLES, ROLE_LABEL, type Action } from "@/core/permissions";
import { TERMS, roleLabel } from "@/core/terms";
import type { NabizEvent, Role, SegmentId } from "@/core/types";
import type { Membership } from "@/data/firebase-repo";
import { getRepo } from "@/data";
import { DEMO_ROLES_FOR } from "./session";
import { firebaseConfigured } from "@/data/firebase-repo";
import { exitDemo } from "@/data/mode";
import { allowed, useAuth } from "./AuthProvider";
import Icon, { type IconName } from "./Icon";
import styles from "./shell.module.css";

export type NavKey = "panel" | "saha" | "eylemler" | "nabiz" | "rapor" | "ozet" | "kayit" | "bildir" | "siper" | "rehber" | "bina" | "ekip" | "kurum" | "profil";

const NAV: { key: NavKey; href: string; label: string; icon: IconName; need: Action | Action[] }[] = [
  { key: "panel", href: "/panel", label: "Genel bakış", icon: "home", need: "panel.view" },
  { key: "saha", href: "/saha", label: "Saha taraması", icon: "scan", need: "saha.answer" },
  { key: "eylemler", href: "/eylemler", label: "Eylemler", icon: "check", need: "finding.view" },
  { key: "nabiz", href: "/nabiz", label: "Nabız", icon: "pulse", need: ["nabiz.respond", "guardian.view"] },
  { key: "bildir", href: "/bildir", label: "Risk bildir", icon: "alert", need: "risk.report" },
  { key: "ozet", href: "/ozet", label: "Yönetici özeti", icon: "shield", need: "org.manage" },
  { key: "siper", href: "/siper", label: "SİPER", icon: "layers", need: "finding.view" },
  { key: "rapor", href: "/rapor", label: "Rapor", icon: "doc", need: "report.view" },
  { key: "ekip", href: "/ekip", label: "Ekip", icon: "team", need: "team.manage" },
  { key: "kayit", href: "/kayit", label: "İşlem kaydı", icon: "clock", need: "org.manage" },
  { key: "rehber", href: "/rehber", label: "Rehber", icon: "book", need: ["panel.view", "guardian.view"] },
  { key: "kurum", href: "/kurum", label: "Ayarlar", icon: "building", need: "org.manage" },
];

/** Menü adları kurum türüne uyar: evde "Ekip" yerine "Aile", "Yönetici özeti" yerine "Aile özeti". */
function navLabel(key: NavKey, label: string, seg: SegmentId | undefined): string {
  if (!seg) return label;
  if (key === "ozet") return TERMS[seg].summary;
  if (key === "ekip") return TERMS[seg].Team;
  if (key === "saha" && seg === "ev") return "Ev taraması";
  return label;
}

const canAny = (m: Membership | null, need: Action | Action[]) =>
  (Array.isArray(need) ? need : [need]).some((a) => allowed(m, a));

/** Oturum yoksa girişe, kurumu yoksa kuruluma yönlendirir. */
export function useGuard(): Membership | null {
  const { status, membership } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (status === "signedOut" || status === "error" || status === "verify") router.replace("/giris");
    if (status === "noOrg") router.replace("/kurulum");
  }, [status, router]);
  return status === "ready" ? membership : null;
}

/** Kurumdaki etkin Nabız olayları (canlı). Demo'da boş. */
export function useActiveNabiz(m: Membership | null) {
  const { demo } = useAuth();
  const [events, setEvents] = useState<NabizEvent[]>([]);
  useEffect(() => {
    if (!m) return;
    let off: (() => void) | undefined;
    let cancelled = false;
    void import("@/data/nabiz").then(({ watchActive }) => {
      if (cancelled) return;
      off = watchActive(m.orgId, (evs) =>
        setEvents(
          evs.filter((e) => e.siteIds.length === 0 || m.siteIds.length === 0 || e.siteIds.some((s) => m.siteIds.includes(s))),
        ),
      );
    });
    return () => {
      cancelled = true;
      off?.();
    };
  }, [m?.orgId, demo, m?.role]); // eslint-disable-line react-hooks/exhaustive-deps
  return events;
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
  const live = useActiveNabiz(m);
  const items = NAV.filter((n) => canAny(m, n.need));
  // Telefonda alt menü: en fazla 4 sekme + Hesap.
  // Öncelik: genel bakış, tarama (yoksa eylemler), Nabız, risk bildir. Gerisi "Hesap" ekranında.
  const pick = (k: NavKey) => items.find((n) => n.key === k);
  const mobile = [pick("panel"), pick("saha") ?? pick("eylemler"), pick("nabiz"), pick("bildir")]
    .filter((n): n is (typeof items)[number] => !!n)
    .concat(items.filter((n) => !["panel", "saha", "eylemler", "nabiz", "bildir", "ekip", "kurum"].includes(n.key)))
    .slice(0, 4);
  const initial = (m?.name || "?").slice(0, 1).toLocaleUpperCase("tr");

  return (
    <div className={styles.layout}>
      <aside className={styles.aside}>
        <Link href="/" className="wordmark" style={{ fontSize: 22 }}>
          risk avcısı<span>.</span>
        </Link>
        {m && (
          <div className={styles.org}>
            <span className={styles.orgName}>{m.orgName || "Kurum"}</span>
            <span className="label">{roleLabel(m.role, m.segment)}{m.owner ? " · kurucu" : ""}</span>
          </div>
        )}
        <nav className={styles.nav} aria-label="Ana menü">
          {items.map((n) => (
            <Link key={n.key} href={n.href} aria-current={n.key === active ? "page" : undefined}>
              <Icon name={n.icon} size={20} />
              {navLabel(n.key, n.label, m?.segment)}
              {n.key === "nabiz" && live.length > 0 && <span className={styles.liveDot} aria-label="etkin olay" />}
            </Link>
          ))}
        </nav>
        <div className={styles.foot}>
          {auth.demo ? (
            <>
              <label className={styles.role}>
                <span className="label">Rol (demo)</span>
                <select className="input" value={m?.role} onChange={(e) => auth.setDemoRole(e.target.value as Role)}>
                  {(m ? DEMO_ROLES_FOR[m.segment] : DEMO_ROLES).map((r) => (
                    <option key={r} value={r}>{m ? roleLabel(r, m.segment) : ROLE_LABEL[r]}</option>
                  ))}
                </select>
              </label>
              {getRepo().mode === "demo" && onReset && (
                <button type="button" className={styles.textBtn} onClick={onReset}>Demo verisini sıfırla</button>
              )}
            </>
          ) : (
            m && (
              <Link href="/profil" className={`${styles.me} ${active === "profil" ? styles.meOn : ""}`}>
                <span className={styles.avatar}>{initial}</span>
                <span className={styles.meText}>
                  <span>{m.name}</span>
                  <span className="muted">{m.email}</span>
                </span>
              </Link>
            )
          )}
        </div>
      </aside>

      <div className={styles.main}>
        <header className={styles.top}>
          <Link href="/" className="wordmark" style={{ fontSize: 20 }}>risk avcısı<span>.</span></Link>
          {m && !auth.demo && (
            <Link href="/profil" className={styles.avatar} aria-label="Hesabım">{initial}</Link>
          )}
        </header>

        {auth.demo && m && <DemoBar m={m} onRole={auth.setDemoRole} />}

        {live.length > 0 && active !== "nabiz" && (
          <Link href="/nabiz" className={`${styles.banner} ${live[0].kind === "gercek" ? styles.bannerReal : ""}`}>
            <span className={styles.pulse} aria-hidden="true" />
            <span>
              <b>{live[0].kind === "gercek" ? "Nabız: gerçek olay" : "Nabız: tatbikat"}</b> · {live[0].title}
            </span>
            <span className={styles.bannerCta}>Durumunu bildir <Icon name="arrow" size={16} /></span>
          </Link>
        )}

        <main className={styles.wrap}>{m ? children(m) : <Skeleton />}</main>
      </div>

      {m && (
        <nav className={styles.tabbar} aria-label="Alt menü">
          {mobile.map((n) => (
            <Link key={n.key} href={n.href} aria-current={n.key === active ? "page" : undefined}>
              <span className={styles.tabIcon}>
                <Icon name={n.icon} />
                {n.key === "nabiz" && live.length > 0 && <span className={styles.liveDot} />}
              </span>
              <span>{n.key === "saha" ? (m?.segment === "ev" ? "Tarama" : "Saha") : n.key === "panel" ? "Panel" : navLabel(n.key, n.label, m?.segment)}</span>
            </Link>
          ))}
          <Link href="/profil" aria-current={active === "profil" || active === "ekip" || active === "kurum" ? "page" : undefined}>
            <span className={styles.tabIcon}><Icon name="user" /></span>
            <span>Hesap</span>
          </Link>
        </nav>
      )}
    </div>
  );
}

/** Tanıtım modunda her ekranın üstünde: hangi kurum türü, kimin gözünden ve çıkış. */
function DemoBar({ m, onRole }: { m: Membership; onRole: (r: Role) => void }) {
  const router = useRouter();
  const live = firebaseConfigured();
  const home = (r: Role) => (r === "guardian" ? "/nabiz" : r === "assessor" ? "/saha" : "/panel");
  return (
    <div className={`${styles.demoBar} no-print`}>
      <span className={styles.demoTag}>Tanıtım</span>
      <label>
        <span className="sr">Kurum türü</span>
        <select
          value={m.segment}
          onChange={(e) => {
            try {
              window.localStorage.setItem("ra.demo.seg", e.target.value);
              window.localStorage.setItem("ra.role", "org_admin");
            } catch {
              /* depolama kapalı */
            }
            window.location.href = "/panel";
          }}
        >
          {DEMO_SEGMENTS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
        </select>
      </label>
      <label>
        <span className="sr">Kimin gözünden</span>
        <select
          value={m.role}
          onChange={(e) => {
            const r = e.target.value as Role;
            onRole(r);
            router.push(home(r));
          }}
        >
          {DEMO_ROLES_FOR[m.segment].map((r) => <option key={r} value={r}>{roleLabel(r, m.segment)} gözünden</option>)}
        </select>
      </label>
      {live && (
        <button
          type="button"
          onClick={() => {
            exitDemo();
            window.location.href = "/";
          }}
        >
          Tanıtımdan çık
        </button>
      )}
    </div>
  );
}

const DEMO_SEGMENTS: { id: Membership["segment"]; label: string }[] = [
  { id: "okul", label: "Örnek Koleji (okul)" },
  { id: "kurum", label: "Örnek Holding (şirket)" },
  { id: "kobi", label: "Örnek Lokanta (KOBİ)" },
  { id: "ev", label: "Yılmaz ailesi (ev)" },
];

function Skeleton() {
  return (
    <div className={styles.skeleton} aria-busy="true" aria-label="Yükleniyor">
      <div style={{ width: "30%", height: 14 }} />
      <div style={{ width: "60%", height: 40 }} />
      <div style={{ width: "100%", height: 120 }} />
      <div style={{ width: "100%", height: 220 }} />
    </div>
  );
}

/** Kısa bilgi mesajı (toast). */
export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 2600);
    return () => clearTimeout(t);
  }, [msg]);
  const node = msg ? <div className="toast" role="status">{msg}</div> : null;
  return [node, setMsg] as const;
}
