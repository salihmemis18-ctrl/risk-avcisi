// SİPER senaryo laboratuvarı: bir olay anını adım adım oynatır ve hangi adımın hangi eksik yüzünden koptuğunu gösterir.
// Süre ya da can kaybı tahmini YAPMAZ: yalnızca tarama cevaplarından hazırlığı okur.

import { itemsFor } from "./checklist";
import { areaScores, overallScore } from "./scoring";
import type { Answer, Assessment, Finding, SegmentId } from "./types";

export interface ScenarioStep {
  name: string;
  /** Bu adımda ne olması gerekir? */
  goal: string;
  items: string[];
}

export interface Scenario {
  id: string;
  name: string;
  icon: string;
  intro: string;
  steps: ScenarioStep[];
  segments?: SegmentId[];
}

export const SCENARIOS: Scenario[] = [
  {
    id: "yangin",
    name: "Yangın ve tahliye",
    icon: "🔥",
    intro: "Mutfakta ya da bir sınıfta yangın çıkıyor; duman koridora yayılıyor.",
    steps: [
      { name: "Fark etme", goal: "Yangın ilk dakikada algılanır.", items: ["yangin.01", "yangin.05", "yangin.06"] },
      { name: "Haber verme", goal: "Herkes alarmı duyar, elektrik kesilse bile.", items: ["haberlesme.01", "yangin.01"] },
      { name: "İlk müdahale", goal: "Küçük yangın söndürücüyle bastırılır.", items: ["yangin.02", "acil.03"] },
      { name: "Tahliye", goal: "Herkes açık ve görünen yollardan çıkar.", items: ["yangin.04", "yangin.03", "acil.05", "acil.04"] },
      { name: "Toplanma ve yoklama", goal: "Kimin dışarıda, kimin içeride olduğu bilinir.", items: ["cevre.04", "afet.04"] },
      { name: "Müdahale ve bilgi", goal: "İtfaiye bilgilendirilir, yakınlara haber verilir.", items: ["haberlesme.03", "haberlesme.04", "saglik.01"] },
    ],
  },
  {
    id: "deprem",
    name: "Deprem",
    icon: "🌐",
    intro: "Mesai ya da ders saatinde güçlü bir deprem oluyor.",
    steps: [
      { name: "Sarsıntı anı", goal: "Devrilen, düşen, kırılan bir şey kimseyi yaralamaz.", items: ["afet.01", "bina.03", "bina.04"] },
      { name: "Bina güvenliği", goal: "Binanın durumu bilinir, hasar varsa kullanılmaz.", items: ["bina.01", "bina.02"] },
      { name: "İkincil tehlikeler", goal: "Gaz ve elektrik hızla kesilir, yangın çıkmaz.", items: ["afet.05", "teknik.03", "teknik.01"] },
      { name: "Tahliye", goal: "Çıkışlar açık, kroki biliniyor, özel gereksinimli kişiler yalnız değil.", items: ["yangin.04", "yangin.03", "acil.04", "acil.02"] },
      { name: "Toplanma ve yoklama", goal: "Şebeke çökse de herkes sayılır.", items: ["cevre.04", "afet.04", "haberlesme.02"] },
      { name: "İlk 72 saat", goal: "Yardım gelene kadar ilk yardım, su ve battaniye yeter.", items: ["saglik.01", "saglik.02", "afet.02", "afet.03"] },
      { name: "Toparlanma", goal: "Kayıtlar güvende, işin nerede süreceği belli.", items: ["sureklilik.03", "sureklilik.06", "haberlesme.04"] },
    ],
  },
  {
    id: "elektrik",
    name: "Uzun elektrik kesintisi",
    icon: "⚡",
    intro: "Akşam saatlerinde bölgede saatlerce sürecek bir elektrik kesintisi başlıyor.",
    steps: [
      { name: "Karanlıkta çıkış", goal: "Acil aydınlatma yanar, yollar görünür.", items: ["yangin.03"] },
      { name: "Haber verme", goal: "Anons ve alarm elektriksiz de çalışır.", items: ["haberlesme.01", "haberlesme.02"] },
      { name: "Asansör ve teknik", goal: "Asansörde kalan kurtarılır, elektrik dönünce yangın çıkmaz.", items: ["teknik.04", "teknik.01", "teknik.02"] },
      { name: "Süreklilik", goal: "Kritik işler ve kayıtlar yedekten sürer.", items: ["sureklilik.01", "siber.03", "sureklilik.06"] },
    ],
  },
  {
    id: "sel",
    name: "Sel ve su baskını",
    icon: "🌊",
    intro: "Şiddetli yağışta bodrum kat ve bahçe su alıyor.",
    steps: [
      { name: "Konum riski", goal: "Binanın taşkın alanında olup olmadığı bilinir.", items: ["cevre.03"] },
      { name: "Elektrik güvenliği", goal: "Su ile elektrik buluşmadan ana şalter kesilir.", items: ["afet.05", "teknik.01"] },
      { name: "Haber ve tahliye", goal: "Alt katlardakiler zamanında uyarılıp çıkarılır.", items: ["haberlesme.01", "yangin.04", "cevre.04"] },
      { name: "Kayıt ve süreklilik", goal: "Bodrumdaki arşiv ve sunucu kaybolsa da kopya vardır.", items: ["siber.03", "sureklilik.06", "sureklilik.03"] },
    ],
  },
  {
    id: "gaz",
    name: "Gaz kaçağı",
    icon: "💨",
    intro: "Kazan dairesinde ya da mutfakta gaz kokusu alınıyor.",
    steps: [
      { name: "Önleme", goal: "Tesisat ve kombi bakımlı, kaçak olasılığı düşük.", items: ["teknik.03", "yangin.05"] },
      { name: "Kesme", goal: "Ana vana biliniyor, hızla kapatılır.", items: ["afet.05"] },
      { name: "Uyarı ve tahliye", goal: "Kıvılcım çıkarmadan herkes uyarılır ve çıkar.", items: ["haberlesme.01", "yangin.04", "cevre.04"] },
      { name: "Müdahale", goal: "Doğru numaralar elde, eğitimli kişi yönetir.", items: ["haberlesme.03", "acil.03"] },
    ],
  },
  {
    id: "giris",
    name: "İzinsiz giriş",
    icon: "🚪",
    intro: "Kimliği belirsiz biri binaya girmeye çalışıyor.",
    segments: ["okul", "kurum", "kobi"],
    steps: [
      { name: "Engelleme", goal: "Girişler kontrollü, çevre duvarı sağlam.", items: ["erisim.01", "erisim.03", "erisim.05"] },
      { name: "Fark etme", goal: "Kamera ve aydınlatma kör nokta bırakmaz.", items: ["erisim.02", "cevre.05"] },
      { name: "Koruma", goal: "Çocuk yanlış kişiye teslim edilmez, bildirim yolu bellidir.", items: ["erisim.04", "koruma.02"] },
      { name: "Haber verme", goal: "İçerideki herkes sessizce uyarılır, 155 aranır.", items: ["haberlesme.01", "haberlesme.03"] },
    ],
  },
  {
    id: "veri",
    name: "Siber saldırı ve veri kaybı",
    icon: "🛡",
    intro: "Bir çalışan sahte e-postadaki bağlantıya tıklıyor; dosyalar şifreleniyor.",
    steps: [
      { name: "Önleme", goal: "Çalışan oltalamayı tanır, hesaplar iki adımlı.", items: ["siber.05", "siber.02", "siber.04"] },
      { name: "Kişisel veri", goal: "Hangi verinin nerede olduğu bilinir, bildirim yapılabilir.", items: ["siber.01"] },
      { name: "Geri dönüş", goal: "Ayrı ve bina dışı yedekten geri yüklenir.", items: ["siber.03", "sureklilik.06"] },
      { name: "Süreklilik", goal: "İş, sistemler dönene kadar sürer.", items: ["sureklilik.01", "sureklilik.04"] },
    ],
  },
];

export type LinkState = "saglam" | "zayif" | "kirik" | "bilinmiyor";

export interface StepResult {
  step: ScenarioStep;
  state: LinkState;
  /** Bazı soruları henüz taranmadı. */
  partial: boolean;
  links: { itemId: string; state: LinkState; finding?: Finding }[];
}

export interface ScenarioResult {
  scenario: Scenario;
  /** 0–100: bu senaryoya ilişkin soruların hazırlık oranı. Taranmamış sorular hesaba girmez. */
  readiness: number | null;
  steps: StepResult[];
  /** İlk kopan adım. */
  breakAt: number | null;
  covered: number;
  total: number;
}

function linkState(a: Answer | undefined, f: Finding | undefined): LinkState {
  if (!a || a.status === "kontrol_edilemedi") return "bilinmiyor";
  if (f?.state === "kapandi") return "saglam";
  if (a.status === "uygun_degil") return "kirik";
  if (a.status === "kismen") return "zayif";
  return "saglam";
}

export function runScenario(sc: Scenario, segment: SegmentId, a: Assessment, findings: Finding[]): ScenarioResult {
  const inSeg = new Set(itemsFor(segment).map((i) => i.id));
  const byItem = new Map(findings.map((f) => [f.itemId, f]));
  let got = 0;
  let max = 0;
  const seen = new Set<string>();
  let covered = 0;
  const steps: StepResult[] = sc.steps
    .map((step) => {
      const links = step.items
        .filter((id) => inSeg.has(id) && a.answers[id]?.status !== "kapsam_disi")
        .map((itemId) => {
          const f = byItem.get(itemId);
          const st = linkState(a.answers[itemId], f);
          if (!seen.has(itemId)) {
            seen.add(itemId);
            if (st !== "bilinmiyor") {
              covered++;
              max += 2;
              got += st === "saglam" ? 2 : st === "zayif" ? 1 : 0;
            }
          }
          return { itemId, state: st, finding: f };
        });
      const has = (w: LinkState) => links.some((l) => l.state === w);
      const state: LinkState = has("kirik") ? "kirik" : has("zayif") ? "zayif" : has("saglam") ? "saglam" : "bilinmiyor";
      return { step, state, partial: state !== "bilinmiyor" && has("bilinmiyor"), links };
    })
    .filter((s) => s.links.length > 0);
  const breakAt = steps.findIndex((s) => s.state === "kirik");
  return {
    scenario: sc,
    readiness: max === 0 ? null : Math.round((got / max) * 100),
    steps,
    breakAt: breakAt === -1 ? null : breakAt,
    covered,
    total: seen.size,
  };
}

export function scenariosFor(segment: SegmentId): Scenario[] {
  return SCENARIOS.filter((s) => !s.segments || s.segments.includes(segment));
}

// ---- Önlem optimizasyonu --------------------------------------------------

/** Bir sorunun cevabı "uygun" olsaydı genel puan kaç olurdu? (Düzeltme yapılıp yeniden kontrol edilince.) */
export function scoreIf(a: Assessment, itemIds: string[]): number | null {
  const answers = { ...a.answers };
  for (const id of itemIds) {
    const prev = answers[id];
    if (prev) answers[id] = { ...prev, status: "uygun" };
  }
  return overallScore(areaScores({ ...a, answers }));
}

export const COST_UNITS = { dusuk: 1, orta: 3, yuksek: 8 } as const;

export interface OptStep {
  finding: Finding;
  gain: number;
  scoreAfter: number;
  units: number;
}

/**
 * Bütçe (iş gücü birimi) içinde puanı en çok artıran işler. Açgözlü seçim: birim başına puan kazancı yüksek olan önce;
 * eşitlikte risk puanı yüksek olan. Kritik bulgular bütçeden bağımsız her zaman başa alınır.
 */
export function optimize(a: Assessment, findings: Finding[], budget: number): { steps: OptStep[]; base: number | null; skipped: Finding[] } {
  const open = findings.filter((f) => f.state !== "kapandi" && a.answers[f.itemId]);
  const base = overallScore(areaScores(a));
  const chosen: string[] = [];
  const steps: OptStep[] = [];
  let left = budget;
  let current = base ?? 0;
  const pool = [...open];
  const units = (f: Finding) => COST_UNITS[f.record?.cost ?? "orta"];
  // Kritikler önce.
  for (const f of pool.filter((x) => x.level === "kritik").sort((x, y) => y.score - x.score)) {
    chosen.push(f.itemId);
    const after = scoreIf(a, chosen) ?? current;
    steps.push({ finding: f, gain: after - current, scoreAfter: after, units: units(f) });
    current = after;
    left -= units(f);
  }
  let rest = pool.filter((x) => x.level !== "kritik");
  while (rest.length) {
    let best: { f: Finding; after: number; ratio: number } | null = null;
    for (const f of rest) {
      if (units(f) > left) continue;
      const after = scoreIf(a, [...chosen, f.itemId]) ?? current;
      const ratio = (after - current + f.score / 100) / units(f);
      if (!best || ratio > best.ratio) best = { f, after, ratio };
    }
    if (!best) break;
    chosen.push(best.f.itemId);
    steps.push({ finding: best.f, gain: best.after - current, scoreAfter: best.after, units: units(best.f) });
    current = best.after;
    left -= units(best.f);
    rest = rest.filter((x) => x.itemId !== best!.f.itemId);
  }
  return { steps, base, skipped: rest };
}
