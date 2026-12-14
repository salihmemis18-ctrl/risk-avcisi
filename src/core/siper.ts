// SİPER analizi: tek tek bulgular yerine, birlikte daha büyük bir tehlike oluşturan bulgu zincirleri.
// Kurallar açıktır, yapay zekâ tahmini değildir: her zincirin neden oluştuğu halka halka gösterilir.

import { itemsFor } from "./checklist";
import type { CostBand, Finding, RiskLevel, SegmentId } from "./types";

export interface ChainDef {
  id: string;
  name: string;
  /** Zincir tamamlanırsa ne olur (tek cümle). */
  effect: string;
  /** Halkalar neden birlikte daha tehlikeli? */
  why: string;
  parts: string[];
  /** Zincirin oluşması için en az kaç halkanın zayıf olması gerekir. */
  min: number;
  /** Bu halka zayıf değilse zincir oluşmaz. */
  anchor?: string;
  segments?: SegmentId[];
}

export const CHAINS: ChainDef[] = [
  {
    id: "tahliye",
    name: "Tahliye zinciri kopuk",
    effect: "Acil durumda insanlar çıkışta sıkışabilir, toplanma alanına geç ulaşır.",
    why: "Güvenli tahliye; açık çıkış, görünen yön, bilinen kroki, belirli toplanma alanı ve prova edilmiş bir tatbikata birlikte dayanır. Biri eksikse diğerleri telafi eder; ikisi eksikse tahliye aksar.",
    parts: ["yangin.04", "yangin.03", "acil.05", "cevre.04", "acil.02"],
    min: 2,
  },
  {
    id: "yangin",
    name: "Yangın geç fark edilir ve büyür",
    effect: "Küçük bir yangın, fark edilip söndürülemeden binaya yayılabilir.",
    why: "Yangını erken fark eden alarm, herkesi uyaran anons ve ilk dakikada söndüren tüp bir bütündür. Yanıcı malzeme ya da riskli mutfak bu zincire yakıt ekler.",
    parts: ["yangin.01", "haberlesme.01", "yangin.02", "yangin.06", "yangin.05"],
    min: 2,
  },
  {
    id: "deprem",
    name: "Sarsıntıda yaralanma ve ikincil yangın",
    effect: "Düşen eşya ve kırılan cam yaralar; gaz ve elektrik kesilemezse yangın çıkabilir.",
    why: "Depremde can kaybının önemli bir kısmı yapısal olmayan unsurlardan ve deprem sonrası yangından gelir. Sabitlenmemiş eşya ile kesilemeyen gaz bir araya gelince zarar katlanır.",
    parts: ["afet.01", "bina.04", "bina.03", "afet.05", "teknik.03"],
    min: 2,
  },
  {
    id: "ozel",
    name: "Özel gereksinimli kişiler geride kalabilir",
    effect: "Hareket kısıtı olan kişi tahliyede yardımsız ve yolsuz kalır.",
    why: "Özel tahliye planı yoksa bu kişiler açık bir çıkışa, görünen bir yöne ve yanlarında eğitimli birine her zamankinden çok muhtaçtır.",
    parts: ["acil.04", "yangin.04", "yangin.03", "acil.03"],
    anchor: "acil.04",
    min: 2,
  },
  {
    id: "iletisim",
    name: "Olaydan sonra kimseye ulaşılamaz",
    effect: "Kimin güvende, kimin kayıp olduğu saatlerce bilinmez; aileler panikle binaya gelir.",
    why: "Yoklama yöntemi, alternatif haberleşme, basılı iletişim listesi ve yakınlara bilgi verme planı aynı soruya cevap verir: şebeke çökünce ne yapacağız?",
    parts: ["afet.04", "haberlesme.02", "haberlesme.03", "haberlesme.04", "haberlesme.05", "haberlesme.06"],
    min: 2,
  },
  {
    id: "elektrik",
    name: "Elektrik kaynaklı yangın",
    effect: "Bir kısa devre ya da aşırı yüklenme fark edilmeden yangına dönüşebilir.",
    why: "Korumasız pano ve yorgun kablolar yangını başlatır; çalışmayan alarm onu geç fark ettirir.",
    parts: ["teknik.01", "teknik.02", "teknik.05", "yangin.01"],
    min: 2,
  },
  {
    id: "ilkyardim",
    name: "İlk müdahale yapılamaz",
    effect: "Ambulans gelene kadar geçen kritik dakikalarda yaralıya kimse doğru müdahale edemez.",
    why: "Eğitimli kişi, eksiksiz dolap ve kimin hangi sağlık riskini taşıdığının bilinmesi birlikte çalışır.",
    parts: ["saglik.01", "saglik.02", "acil.03", "saglik.03"],
    min: 2,
  },
  {
    id: "giris",
    name: "İzinsiz giriş fark edilmez",
    effect: "Yetkisiz biri içeri girer ve kimse zamanında fark etmez.",
    why: "Kontrolsüz giriş, zayıf çevre duvarı, kör noktalar ve kayıtsız anahtarlar tek tek idare edilebilir; birlikte kapıyı açık bırakır.",
    parts: ["erisim.01", "erisim.03", "erisim.02", "cevre.05", "erisim.05"],
    min: 2,
  },
  {
    id: "cocuk",
    name: "Çocuğa yönelik risk gözden kaçar",
    effect: "İstismar ya da yanlış kişiye teslim gibi bir durum zamanında fark edilmez.",
    why: "Personel taraması, bildirim yolu, eğitim, gözetim ve teslim kuralı aynı korumanın parçalarıdır.",
    parts: ["koruma.01", "koruma.02", "koruma.03", "koruma.04", "erisim.04"],
    min: 2,
    segments: ["okul", "kurum"],
  },
  {
    id: "veri",
    name: "Veri kaybı geri getirilemez",
    effect: "Bir saldırı ya da bina hasarı sonrası kayıtlar kalıcı olarak kaybolur.",
    why: "Zayıf hesap güvenliği saldırıyı kolaylaştırır; ayrı yedek ve bina dışı kopya yoksa geri dönüş yolu da kalmaz.",
    parts: ["siber.02", "siber.03", "siber.04", "sureklilik.06"],
    min: 2,
  },
  {
    id: "kriz",
    name: "Kriz anında karar verecek kimse yok",
    effect: "Olay anında kimin karar vereceği belirsiz kalır, ilk saatler kaybedilir.",
    why: "Yazılı plan, kriz ekibi, yetki devri ve yedek kişiler olmadan, kilit kişi ulaşılamaz olduğunda her şey durur.",
    parts: ["sureklilik.05", "sureklilik.02", "acil.01", "acil.03"],
    min: 2,
  },
  {
    id: "72saat",
    name: "İlk 72 saati kendi imkânlarıyla geçiremez",
    effect: "Büyük bir afette yardım gelene kadar su, ilaç ve iletişim sıkıntısı yaşanır.",
    why: "Büyük afetlerde ilk 72 saat herkes kendi hazırlığına kalır: çanta, stok, ilk yardım malzemesi ve buluşma planı birlikte gerekir.",
    parts: ["afet.02", "afet.03", "afet.04", "haberlesme.06", "saglik.02"],
    min: 2,
  },
];

export interface ChainLink {
  itemId: string;
  /** zayif: açık bulgu var · saglam: uygun ya da bulgusu kapandı · bilinmiyor: taranmadı */
  state: "zayif" | "saglam" | "bilinmiyor";
  finding?: Finding;
}

export interface ActiveChain {
  def: ChainDef;
  level: RiskLevel;
  links: ChainLink[];
  weak: Finding[];
  /** Zinciri kırmak için kapatılması gereken en az bulgu sayısı. */
  toBreak: number;
  /** Önerilen ilk adımlar (toBreak kadar). */
  fix: Finding[];
  /** İki ya da daha fazla zayıf halkanın aynı yerde olduğu bölgeler. */
  hotZones: string[];
}

const COST_ORDER: Record<CostBand, number> = { dusuk: 0, orta: 1, yuksek: 2 };
const costOf = (f: Finding) => (f.record?.cost ? COST_ORDER[f.record.cost] : 1);
/** Önce ucuz, sonra yüksek riskli. */
const byEase = (a: Finding, b: Finding) => costOf(a) - costOf(b) || b.score - a.score;

function isOpen(f: Finding | undefined): f is Finding {
  return !!f && f.state !== "kapandi";
}

/** Bir lokasyonun açık zincirleri, en tehlikelisi önce. */
export function analyzeChains(segment: SegmentId, findings: Finding[], answered: Set<string>): ActiveChain[] {
  const inSeg = new Set(itemsFor(segment).map((i) => i.id));
  const byItem = new Map(findings.map((f) => [f.itemId, f]));
  const out: ActiveChain[] = [];
  for (const def of CHAINS) {
    if (def.segments && !def.segments.includes(segment)) continue;
    const parts = def.parts.filter((p) => inSeg.has(p));
    if (parts.length < def.min) continue;
    if (def.anchor && !isOpen(byItem.get(def.anchor))) continue;
    const links: ChainLink[] = parts.map((itemId) => {
      const f = byItem.get(itemId);
      if (isOpen(f)) return { itemId, state: "zayif", finding: f };
      return { itemId, state: answered.has(itemId) ? "saglam" : "bilinmiyor", finding: f };
    });
    const weak = links.filter((l) => l.state === "zayif").map((l) => l.finding!);
    if (weak.length < def.min) continue;
    const toBreak = def.anchor ? 1 : weak.length - def.min + 1;
    const fix = def.anchor ? [byItem.get(def.anchor)!] : [...weak].sort(byEase).slice(0, toBreak);
    const zoneCount = new Map<string, number>();
    for (const f of weak) if (f.zone) zoneCount.set(f.zone, (zoneCount.get(f.zone) ?? 0) + 1);
    const hotZones = [...zoneCount].filter(([, n]) => n >= 2).map(([z]) => z);
    const level: RiskLevel =
      weak.some((f) => f.level === "kritik") || weak.length >= 3 || hotZones.length > 0 ? "kritik" : "yuksek";
    out.push({ def, level, links, weak, toBreak, fix, hotZones });
  }
  const rank = (c: ActiveChain) => (c.level === "kritik" ? 1000 : 0) + c.weak.reduce((s, f) => s + f.score, 0);
  return out.sort((a, b) => rank(b) - rank(a));
}

export interface PlanStep {
  finding: Finding;
  /** Bu adımla kırılan zincirler. */
  breaks: ChainDef[];
  /** Bu adımın zayıflattığı ama henüz kırmadığı zincirler. */
  weakens: ChainDef[];
}

/**
 * En az işle tüm zincirleri kıran sıra (açgözlü seçim).
 * Her adımda en çok zincire katkı yapan bulgu seçilir; eşitlikte ucuz ve yüksek riskli olan önce.
 */
export function breakPlan(chains: ActiveChain[]): PlanStep[] {
  const need = new Map(chains.map((c) => [c.def.id, c.toBreak]));
  const weakSet = new Map(chains.map((c) => [c.def.id, new Set((c.def.anchor ? [c.def.anchor] : c.weak.map((f) => f.itemId)))]));
  const findings = new Map<string, Finding>();
  for (const c of chains) for (const f of c.weak) findings.set(f.itemId, f);
  const steps: PlanStep[] = [];
  const done = new Set<string>();
  for (let guard = 0; guard < 100; guard++) {
    const live = chains.filter((c) => (need.get(c.def.id) ?? 0) > 0);
    if (!live.length) break;
    let best: Finding | null = null;
    let bestGain = 0;
    for (const f of findings.values()) {
      if (done.has(f.itemId)) continue;
      const gain = live.filter((c) => weakSet.get(c.def.id)!.has(f.itemId)).length;
      if (gain > bestGain || (gain === bestGain && gain > 0 && best && byEase(f, best) < 0)) {
        best = f;
        bestGain = gain;
      }
    }
    if (!best) break;
    done.add(best.itemId);
    const breaks: ChainDef[] = [];
    const weakens: ChainDef[] = [];
    for (const c of live) {
      if (!weakSet.get(c.def.id)!.has(best.itemId)) continue;
      const n = (need.get(c.def.id) ?? 0) - 1;
      need.set(c.def.id, n);
      (n <= 0 ? breaks : weakens).push(c.def);
    }
    steps.push({ finding: best, breaks, weakens });
  }
  return steps;
}

/** Bir bulgunun içinde bulunduğu açık zincirler (Eylemler ekranındaki rozet için). */
export function chainsOf(chains: ActiveChain[]): Map<string, ChainDef[]> {
  const m = new Map<string, ChainDef[]>();
  for (const c of chains) for (const f of c.weak) m.set(f.itemId, [...(m.get(f.itemId) ?? []), c.def]);
  return m;
}
