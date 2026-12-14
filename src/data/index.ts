import { createDemoRepo } from "./demo-repo";
import { createFirebaseRepo } from "./firebase-repo";
import { demoActive } from "./mode";
import type { Repo } from "./repo";
import { audit, currentActor } from "./audit";
import { itemFor } from "@/core/checklist";
import { FINDING_TEXT } from "@/core/findings-text";
import { variant } from "@/core/variants";
import type { AnswerStatus, FindingRecord } from "@/core/types";

let repo: Repo | undefined;

/** Firebase ayarları varsa gerçek depo, yoksa demo. Yazma işlemleri işlem kaydına düşer. */
export function getRepo(): Repo {
  if (!repo) repo = withAudit(demoActive() ? createDemoRepo() : createFirebaseRepo());
  return repo;
}

const STATUS: Record<AnswerStatus, string> = {
  uygun: "Uygun",
  kismen: "Kısmen",
  uygun_degil: "Uygun değil",
  kapsam_disi: "Geçerli değil",
  kontrol_edilemedi: "Kontrol edilemedi",
};

function findingName(itemId: string): string {
  const seg = currentActor()?.segment ?? "okul";
  return variant(itemId, seg)?.finding ?? FINDING_TEXT[itemId] ?? itemFor(itemId, seg)?.question ?? itemId;
}

function recordAction(rec: FindingRecord, name: string) {
  if (rec.state === "kapandi" && rec.verifiedBy) return ["bulgu.onay", `Kapanışı onayladı: ${name}`] as const;
  if (rec.state === "kapandi") return ["bulgu.kapat", `Kanıtla kapattı: ${name} · “${rec.evidenceNote ?? ""}”`] as const;
  if (rec.state === "dogrulama") return ["bulgu.onaya", `Kapatıp onaya gönderdi: ${name} · “${rec.evidenceNote ?? ""}”`] as const;
  if (rec.state === "devam" && rec.returnNote) return ["bulgu.geri", `Yetersiz bulup geri gönderdi: ${name} · “${rec.returnNote}”`] as const;
  if (rec.state === "devam") return ["bulgu.basla", `İşe başlandı: ${name}`] as const;
  const extra = [rec.owner ? `sorumlu ${rec.owner}` : "", rec.cost ? `maliyet ${rec.cost === "dusuk" ? "düşük" : rec.cost === "orta" ? "orta" : "yüksek"}` : ""].filter(Boolean).join(", ");
  return ["bulgu.ata", `${extra ? extra.charAt(0).toLocaleUpperCase("tr") + extra.slice(1) : "Bilgileri güncellendi"}: ${name}`] as const;
}

function withAudit(r: Repo): Repo {
  return {
    ...r,
    async createAssessment(ref, segment, assessorId) {
      const a = await r.createAssessment(ref, segment, assessorId);
      void audit("tarama.yeni", "Yeni saha taraması başlattı", ref.siteId, ref.orgId);
      return a;
    },
    async saveAnswer(a, answer) {
      await r.saveAnswer(a, answer);
      const q = itemFor(answer.itemId, currentActor()?.segment ?? "okul")?.question ?? answer.itemId;
      const note = answer.note ? ` · “${answer.note}”` : "";
      void audit("cevap", `${STATUS[answer.status]} işaretledi: ${q}${note}`, a.siteId, a.orgId);
    },
    async setBuilding(ref, building) {
      await r.setBuilding(ref, building);
      void audit("yer.konum", `Bina modelini güncelledi: ${building.blocks.map((b) => b.name).join(", ")}`, ref.siteId, ref.orgId);
    },
    async setEvidence(ref, ev) {
      const prev = await r.getEvidence(ref).catch(() => ({}) as typeof ev);
      await r.setEvidence(ref, ev);
      if (ev.lastDrillAt && ev.lastDrillAt !== prev.lastDrillAt) void audit("kanit", "Tatbikat kaydetti", ref.siteId, ref.orgId);
      if (ev.nabizTestedAt && ev.nabizTestedAt !== prev.nabizTestedAt) void audit("kanit", "Nabız testi yapıldı olarak kaydetti", ref.siteId, ref.orgId);
    },
    async setFindingRecord(ref, itemId, rec) {
      await r.setFindingRecord(ref, itemId, rec);
      const [action, text] = recordAction(rec, findingName(itemId));
      void audit(action, text, ref.siteId, ref.orgId);
    },
  };
}

export const DEMO_REF = { orgId: "ornek", siteId: "kadikoy" };
export type { Repo, SiteRef } from "./repo";
