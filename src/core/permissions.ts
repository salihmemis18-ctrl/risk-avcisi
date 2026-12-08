// Kim ne yapabilir? Ekranlar bu tabloya bakar; firestore.rules aynı kuralı sunucuda uygular.

import type { Role } from "./types";

export type Action =
  | "panel.view" // genel bakış, puanlar
  | "saha.answer" // saha taramasında cevap vermek
  | "finding.view"
  | "finding.assign" // sorumlu atamak
  | "finding.start" // "başladık" demek
  | "finding.close" // kanıtla kapatmak
  | "finding.verify" // kritik bulgunun kapanışını onaylamak (kapatan kişi dışında)
  | "report.view"
  | "evidence.record" // tatbikat / Nabız testi kaydı
  | "nabiz.start" // olay ya da tatbikat başlatmak, bitirmek
  | "nabiz.board" // herkesin durumunu görmek
  | "nabiz.respond" // kendi durumunu bildirmek
  | "class.report" // sınıf yoklaması girmek
  | "guardian.view" // velinin çocuğunun sınıfını görmesi
  | "team.manage" // davet, rol, kampüs atama
  | "org.manage" // kurum ve kampüs ayarları
  | "risk.report" // "bir risk gördüm" bildirimi yapmak
  | "risk.triage"; // gelen bildirimleri değerlendirmek

const TABLE: Record<Role, Action[]> = {
  platform_admin: [
    "panel.view", "saha.answer", "finding.view", "finding.assign", "finding.start", "finding.close", "finding.verify", "report.view",
    "evidence.record", "nabiz.start", "nabiz.board", "nabiz.respond", "class.report", "team.manage", "org.manage",
   "risk.report", "risk.triage"],
  org_admin: [
    "panel.view", "finding.view", "finding.assign", "finding.start", "finding.close", "finding.verify", "report.view", "evidence.record",
    "nabiz.start", "nabiz.board", "nabiz.respond", "class.report", "team.manage", "org.manage",
   "risk.report", "risk.triage"],
  site_admin: [
    "panel.view", "finding.view", "finding.assign", "finding.start", "finding.close", "finding.verify", "report.view", "evidence.record",
    "nabiz.start", "nabiz.board", "nabiz.respond", "class.report",
   "risk.report", "risk.triage"],
  assessor: ["panel.view", "saha.answer", "finding.view", "finding.verify", "report.view", "nabiz.respond", "risk.report"],
  staff: ["panel.view", "finding.view", "finding.start", "nabiz.respond", "class.report", "risk.report"],
  guardian: ["guardian.view", "nabiz.respond"],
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
export const DEMO_ROLES: Role[] = ["org_admin", "site_admin", "assessor", "staff", "guardian"];
