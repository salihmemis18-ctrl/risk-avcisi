// Veri erişim sözleşmesi. Ekranlar yalnızca bu arayüzü bilir.
// İki uygulaması var: demo (tarayıcıda, Firebase'siz) ve firebase.
// Her çağrı kurum (orgId) ile başlar: bir kurumun verisi asla başka kurumun yolundan okunmaz.

import type { Answer, Assessment, FindingRecord, Org, SegmentId, Site, SiteEvidence } from "@/core/types";

export interface SiteRef {
  orgId: string;
  siteId: string;
}

export interface Repo {
  readonly mode: "demo" | "firebase";
  getOrg(orgId: string): Promise<Org | null>;
  /** Kampüsler. `onlyIds` verilirse yalnızca onlar (yönetici olmayanlar yalnızca atandıklarını okuyabilir). */
  listSites(orgId: string, onlyIds?: string[]): Promise<Site[]>;
  getSite(ref: SiteRef): Promise<Site | null>;
  /** Kampüsün en son değerlendirmesi. */
  latestAssessment(ref: SiteRef): Promise<Assessment | null>;
  /** Kampüs için yeni (boş) saha taraması açar. */
  createAssessment(ref: SiteRef, segment: SegmentId, assessorId: string): Promise<Assessment>;
  saveAnswer(assessment: Pick<Assessment, "id" | "orgId" | "siteId">, answer: Answer): Promise<void>;
  getEvidence(ref: SiteRef): Promise<SiteEvidence>;
  setEvidence(ref: SiteRef, ev: SiteEvidence): Promise<void>;
  /** Bulgu takip kayıtları, madde id'sine göre. */
  getFindingRecords(ref: SiteRef): Promise<Record<string, FindingRecord>>;
  setFindingRecord(ref: SiteRef, itemId: string, rec: FindingRecord): Promise<void>;
  /** Bina hazırlık modelini kaydeder. */
  setBuilding(ref: SiteRef, building: import("@/core/types").Building): Promise<void>;
  /** Demo verisini başa döndürür (yalnızca demo). */
  reset?(): Promise<void>;
}
