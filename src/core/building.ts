// Bina hazırlık modeli: bulguları blok ve katlara oturtur, deprem anında devreye girecek eksikleri gösterir.
// ÖNEMLİ: Bu bir yapısal analiz değildir. Binanın deprem dayanımı hakkında hiçbir şey söylemez.

import { foldTr } from "./hazards";
import type { AnswerStatus, Building, Finding, RiskLevel, SegmentId } from "./types";

export const MODEL_NOTE =
  "Bu model yapısal analiz değildir; binanın deprem dayanımını göstermez. Renkler yalnızca taramada bulunan eksiklerdir. Dayanım için yetkili bir mühendislik değerlendirmesi gerekir.";

/** Bina modeli girilmemişse önerilen başlangıç. */
export function defaultBuilding(segment: SegmentId): Building {
  if (segment === "ev") return { blocks: ["Salon", "Mutfak", "Yatak odası", "Çocuk odası", "Banyo"].map((name) => ({ name, floors: [] })) };
  if (segment === "kobi") return { blocks: [{ name: "Salon", floors: [] }, { name: "Mutfak", floors: [] }, { name: "Depo", floors: [] }] };
  if (segment === "kurum")
    return {
      blocks: [
        { name: "İdari bina", floors: ["Zemin kat", "1. kat", "2. kat"] },
        { name: "Üretim alanı", floors: [] },
        { name: "Depo", floors: [] },
        { name: "Yemekhane", floors: [] },
        { name: "Kazan dairesi", floors: [] },
      ],
    };
  return {
    blocks: [
      { name: "A blok", floors: ["Zemin kat", "1. kat", "2. kat"] },
      { name: "B blok", floors: ["Zemin kat", "1. kat"] },
      { name: "Spor salonu", floors: [] },
      { name: "Yemekhane", floors: [] },
      { name: "Kazan dairesi", floors: [] },
    ],
  };
}

/** "A blok: Zemin kat, 1. kat" satırlarından model; tersine çevirme için toText. */
export function parseBuilding(text: string): Building {
  const blocks = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 20)
    .map((l) => {
      const [name, rest] = l.split(":");
      const floors = (rest ?? "").split(",").map((f) => f.trim()).filter(Boolean).slice(0, 30);
      return { name: name.trim().slice(0, 40), floors: floors.map((f) => f.slice(0, 30)) };
    })
    .filter((b) => b.name);
  return { blocks };
}

export function buildingToText(b: Building): string {
  return b.blocks.map((x) => (x.floors.length ? `${x.name}: ${x.floors.join(", ")}` : x.name)).join("\n");
}

/** Saha taramasında "Nerede?" önerileri. */
export function zoneOptions(b: Building): string[] {
  return b.blocks.flatMap((x) => (x.floors.length > 1 ? x.floors.map((f) => `${x.name} ${f.toLocaleLowerCase("tr")}`) : [x.name]));
}

const norm = (s: string) => ` ${foldTr(s).toLowerCase().replace(/[.,;:/-]/g, " ").replace(/\s+/g, " ").trim()} `;
/** "1. kat" → "1", "Zemin kat" → "zemin" */
const floorKey = (s: string) => norm(s).replace(/ kat /g, " ").trim();

export interface Placement {
  /** [blok][kat] → bulgular. Katı belli olmayan ya da tek katlı blokta kat -1. */
  cells: Map<string, Finding[]>;
  /** Hiçbir bloğa oturmayan (bina geneli) bulgular. */
  general: Finding[];
}

export const cellKey = (block: number, floor: number) => `${block}:${floor}`;

export function placeFindings(b: Building, findings: Finding[]): Placement {
  const cells = new Map<string, Finding[]>();
  const general: Finding[] = [];
  const blocks = b.blocks.map((x, i) => ({ i, n: norm(x.name), floors: x.floors.map((f, j) => ({ j, k: floorKey(f) })) }));
  for (const f of findings) {
    if (!f.zone) { general.push(f); continue; }
    const z = norm(f.zone);
    const hit = blocks.filter((x) => z.includes(x.n)).sort((a, c) => c.n.length - a.n.length)[0];
    if (!hit) { general.push(f); continue; }
    const rest = z.replace(hit.n, " ");
    let floor = -1;
    if (hit.floors.length > 1) {
      const m = hit.floors.filter((fl) => fl.k && rest.includes(` ${fl.k} `)).sort((a, c) => c.k.length - a.k.length)[0];
      if (m) floor = m.j;
    } else if (hit.floors.length === 1) floor = 0;
    const key = cellKey(hit.i, floor);
    cells.set(key, [...(cells.get(key) ?? []), f]);
  }
  return { cells, general };
}

const ORDER: RiskLevel[] = ["kritik", "yuksek", "orta", "dusuk"];
export function worst(fs: Finding[]): RiskLevel | null {
  const open = fs.filter((f) => f.state !== "kapandi");
  for (const l of ORDER) if (open.some((f) => f.level === l)) return l;
  return null;
}

/** Deprem senaryosunda devreye giren eksikler ve ne olacağı. */
export const QUAKE: Record<string, { phase: "sarsinti" | "sonra"; text: string }> = {
  "afet.01": { phase: "sarsinti", text: "Sabitlenmemiş dolap ve raflar devrilir; yanındaki kişiyi yaralar, kapıyı kapatabilir." },
  "bina.04": { phase: "sarsinti", text: "Asma tavan ya da cephe parçası düşer." },
  "bina.03": { phase: "sarsinti", text: "Camlar kırılır, korkuluk tutmayabilir." },
  "bina.02": { phase: "sarsinti", text: "Görünür hasar olan taşıyıcı elemanlar ilk bakılması gereken yerdir. Bina sarsıntıdan sonra mühendis bakmadan kullanılmamalı." },
  "teknik.03": { phase: "sonra", text: "Bakımsız gaz tesisatında kaçak ve yangın riski artar." },
  "afet.05": { phase: "sonra", text: "Gaz ve elektrik ana vanası bilinmiyorsa hızlı kesilemez." },
  "teknik.01": { phase: "sonra", text: "Korumasız pano kısa devrede yangın başlatabilir." },
  "teknik.02": { phase: "sonra", text: "Hasarlı kablo ve uzatmalar kıvılcım çıkarabilir." },
  "yangin.04": { phase: "sonra", text: "Kilitli ya da önü kapalı çıkış tahliyeyi durdurur." },
  "yangin.03": { phase: "sonra", text: "Elektrik kesilince işaretsiz ve ışıksız kaçış yolu karanlıkta kalır." },
  "haberlesme.01": { phase: "sonra", text: "Elektrik yoksa anons yapılamaz, tahliye emri herkese ulaşmaz." },
  "acil.04": { phase: "sonra", text: "Özel gereksinimli kişi yardımcısız kalabilir." },
  "cevre.04": { phase: "sonra", text: "Belirsiz toplanma alanında yoklama yapılamaz." },
  "afet.04": { phase: "sonra", text: "Kimin güvende olduğu bilinemez." },
  "afet.02": { phase: "sonra", text: "Afet çantası yoksa ilk saatlerde su, ilaç ve ışık sıkıntısı olur." },
};

export interface QuakeView {
  during: Finding[];
  after: Finding[];
  /** Bina deprem performans değerlendirmesi (bina.01) durumu. */
  performance: "yapildi" | "eksik" | "bilinmiyor";
}

export function quakeView(findings: Finding[], answers: Record<string, { status: AnswerStatus }>): QuakeView {
  const open = findings.filter((f) => f.state !== "kapandi" && QUAKE[f.itemId]);
  const a = answers["bina.01"]?.status;
  const closed = findings.find((f) => f.itemId === "bina.01")?.state === "kapandi";
  return {
    during: open.filter((f) => QUAKE[f.itemId].phase === "sarsinti"),
    after: open.filter((f) => QUAKE[f.itemId].phase === "sonra"),
    performance: a === "uygun" || closed ? "yapildi" : a === "uygun_degil" || a === "kismen" ? "eksik" : "bilinmiyor",
  };
}
