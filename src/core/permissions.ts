// Kim ne yapabilir? Ekranlar bu tabloya bakar; firestore.rules aynı kuralı sunucuda uygular.

import type { Role } from "./types";

export type Action =
  | "panel.view" // genel bakış
  | "saha.answer" // saha taramasında cevap vermek
  | "finding.assign" // sorumlu atamak
  | "finding.start" // "başladık" demek
  | "finding.close" // kanıtla kapatmak
  | "report.view"
  | "evidence.record"; // tatbikat / Nabız testi kaydı

const TABLE: Record<Role, Action[]> = {
  platform_admin: ["panel.view", "saha.answer", "finding.assign", "finding.start", "finding.close", "report.view", "evidence.record"],
  org_admin: ["panel.view", "finding.assign", "finding.start", "finding.close", "report.view", "evidence.record"],
  site_admin: ["panel.view", "finding.assign", "finding.start", "finding.close", "report.view", "evidence.record"],
  assessor: ["panel.view", "saha.answer", "report.view"],
  staff: ["panel.view", "finding.start"],
  guardian: [],
};

export function can(role: Role, action: Action): boolean {
  return TABLE[role].includes(action);
}

export const ROLE_LABEL: Record<Role, string> = {
  platform_admin: "Risk Avcısı ekibi",
  org_admin: "Kurum yöneticisi",
  site_admin: "Kampüs müdürü",
  assessor: "Değerlendirici",
  staff: "Öğretmen / çalışan",
  guardian: "Veli",
};

/** Demo'da seçilebilen roller. */
export const DEMO_ROLES: Role[] = ["org_admin", "site_admin", "assessor", "staff"];
