// Demo Nabız: tarayıcı içinde canlı yoklamayı taklit eder.
// Olay başlayınca örnek kişilerin cevapları ve sınıf yoklamaları birkaç saniye içinde gelir,
// böylece müdür, öğretmen ve veli ekranları gerçekteki gibi görülebilir.

import type { ClassReport, NabizEvent, NabizKind, NabizResponse, NabizStatus, Role } from "@/core/types";

interface Store {
  events: NabizEvent[];
  responses: Record<string, Record<string, NabizResponse>>;
  classes: Record<string, Record<string, ClassReport>>;
}

const KEY = "ra.demo.nabiz.v1";
const listeners = new Set<() => void>();

function load(): Store {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Store;
  } catch {
    /* bozuk ya da yok */
  }
  return { events: [], responses: {}, classes: {} };
}

function save(s: Store) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* depolama dolu */
  }
  listeners.forEach((f) => f());
}

let ticker: ReturnType<typeof setInterval> | undefined;
function subscribe(f: () => void): () => void {
  listeners.add(f);
  const onStorage = (e: StorageEvent) => e.key === KEY && f();
  window.addEventListener("storage", onStorage);
  // Zamanı gelen örnek cevaplar ekrana düşsün diye saniyede bir yeniden çiz.
  if (!ticker) ticker = setInterval(() => listeners.forEach((g) => g()), 1000);
  f();
  return () => {
    listeners.delete(f);
    window.removeEventListener("storage", onStorage);
    if (listeners.size === 0 && ticker) {
      clearInterval(ticker);
      ticker = undefined;
    }
  };
}

const due = <T extends { at: string }>(x: T) => new Date(x.at).getTime() <= Date.now();

const ofOrg = (orgId: string) => (e: NabizEvent) => ((e as NabizEvent & { orgId?: string }).orgId ?? "ornek") === orgId;
export function watchActive(orgId: string, cb: (e: NabizEvent[]) => void) {
  return subscribe(() => cb(load().events.filter(ofOrg(orgId)).filter((e) => e.active)));
}
export function watchRecent(orgId: string, cb: (e: NabizEvent[]) => void) {
  return subscribe(() => cb(load().events.filter(ofOrg(orgId)).sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, 10)));
}
export function watchResponses(_orgId: string, eid: string, cb: (r: NabizResponse[]) => void) {
  return subscribe(() => cb(Object.values(load().responses[eid] ?? {}).filter(due)));
}
export function watchMine(_orgId: string, eid: string, uid: string, cb: (r: NabizResponse | null) => void) {
  return subscribe(() => cb(load().responses[eid]?.[uid] ?? null));
}
export function watchClasses(_orgId: string, eid: string, cb: (r: ClassReport[]) => void) {
  return subscribe(() => cb(Object.values(load().classes[eid] ?? {}).filter(due)));
}

type Person = [string, Role, string, NabizStatus | null, string?, string?, string[]?];
type Group = [string, string, number, number, string?];

/** Tanıtımdaki her örnek kurum için örnek kişiler ve yoklama birimleri. */
const SAMPLE: Record<string, { people: Person[]; groups: Group[] }> = {
  ornek: {
    people: [
      ["Ayşe Kaya", "staff", "kadikoy", "guvende"],
      ["Mehmet Demir", "staff", "kadikoy", "guvende"],
      ["Zeynep Arslan", "staff", "kadikoy", "guvende"],
      ["Hakan Yıldız", "site_admin", "kadikoy", "guvende"],
      ["Elif Şahin", "staff", "kadikoy", "yardim", "B blok 2. kat, merdivende düştü, bileği ağrıyor", "Binanın içinde", ["Yaralıyım"]],
      ["Burak Çelik", "staff", "atasehir", "guvende"],
      ["Selin Aydın", "staff", "atasehir", "guvende"],
      ["Murat Koç", "staff", "atasehir", "mahsur", "Spor salonu deposu, kapı sıkıştı. 2 öğrenci yanımda, iyiyiz", "Binanın içinde", ["Yanımda öğrenci var", "Kapı sıkıştı"]],
      ["Kerem Aslan", "staff", "kadikoy", null],
      ["Nur Yılmaz", "staff", "atasehir", null],
      ["Deniz Öztürk", "staff", "beylikduzu", "guvende"],
      ["Gül Erdem", "staff", "beylikduzu", "guvende"],
    ],
    groups: [
      ["kadikoy", "3-B", 24, 24],
      ["kadikoy", "4-A", 21, 22, "1 öğrenci revirde, hemşireyle"],
      ["kadikoy", "5-C", 26, 26],
      ["atasehir", "2-A", 18, 20],
      ["beylikduzu", "1-B", 19, 19],
    ],
  },
  "ornek-holding": {
    people: [
      ["Canan Aksoy", "staff", "genel-merkez", "guvende"],
      ["Emre Tunç", "staff", "genel-merkez", "guvende"],
      ["Seda Polat", "site_admin", "genel-merkez", "guvende"],
      ["Okan Er", "staff", "genel-merkez", "yardim", "6. kat toplantı odası, tavan paneli düştü, kolum kesildi", "Binanın içinde", ["Yaralıyım", "İlk yardım lazım"]],
      ["Pelin Su", "staff", "genel-merkez", null],
      ["Kemal Uysal", "staff", "gebze-fabrika", "guvende"],
      ["Fatma Doğan", "staff", "gebze-fabrika", "guvende"],
      ["Ali Rıza Kara", "site_admin", "gebze-fabrika", "guvende"],
      ["Serkan Bulut", "staff", "gebze-fabrika", "mahsur", "Hat 2 kompresör odası, kapı sıkıştı. Yanımda 1 kişi, iyiyiz"],
      ["Yusuf Ateş", "staff", "hadimkoy-depo", "guvende"],
      ["Nihan Öz", "staff", "hadimkoy-depo", "guvende"],
    ],
    groups: [
      ["genel-merkez", "Muhasebe", 14, 14],
      ["genel-merkez", "İnsan kaynakları", 8, 9, "1 kişi izinli, telefonla ulaşıldı"],
      ["gebze-fabrika", "Üretim hattı 1", 42, 42],
      ["gebze-fabrika", "Üretim hattı 2", 37, 39],
      ["hadimkoy-depo", "Depo A vardiyası", 26, 26],
    ],
  },
  "ornek-lokanta": {
    people: [
      ["Hasan Usta", "site_admin", "kadikoy-sube", "guvende"],
      ["Merve Garson", "staff", "kadikoy-sube", "guvende"],
      ["Tolga Komi", "staff", "kadikoy-sube", "yardim", "Mutfakta tencere devrildi, elim yandı"],
      ["Ayten Kasa", "staff", "besiktas-sube", "guvende"],
      ["Rıza Usta", "staff", "besiktas-sube", "guvende"],
    ],
    groups: [
      ["kadikoy-sube", "Mutfak", 6, 6],
      ["kadikoy-sube", "Salon", 7, 7, "Müşteriler karşı parka çıkarıldı"],
      ["besiktas-sube", "Salon", 5, 5],
    ],
  },
  "yilmaz-ailesi": {
    people: [
      ["Anne", "staff", "evimiz", "guvende"],
      ["Baba", "staff", "evimiz", "guvende", "İşteyim, iyiyim. Eve yürüyerek geliyorum"],
      ["Elif (16)", "staff", "evimiz", "guvende", "Okulun bahçesindeyim, öğretmenimle"],
      ["Babaanne", "staff", "evimiz", "yardim", "Evdeyim, merdivenden inemiyorum", "Evde", ["Hareket edemiyorum"]],
      ["Can (9)", "staff", "evimiz", null],
    ],
    groups: [],
  },
};

export async function startEvent(orgId: string, p: { kind: NabizKind; title: string; siteIds: string[]; uid: string; name: string }) {
  const s = load();
  s.events.filter(ofOrg(orgId)).forEach((e) => {
    if (e.active) {
      e.active = false;
      e.endedAt = new Date().toISOString();
    }
  });
  const id = `demo-${Date.now()}`;
  const t0 = Date.now();
  const at = (sec: number) => new Date(t0 + sec * 1000).toISOString();
  const inScope = (site: string) => p.siteIds.length === 0 || p.siteIds.includes(site);
  s.events.push({ orgId, id, kind: p.kind, title: p.title, siteIds: p.siteIds, startedAt: at(0), startedBy: p.uid, startedByName: p.name, active: true } as NabizEvent);
  s.responses[id] = {};
  const sample = SAMPLE[orgId] ?? SAMPLE.ornek;
  sample.people.forEach(([name, role, site, status, note, place, needs], i) => {
    if (!status || !inScope(site)) return;
    const uid = `ornek-${i}`;
    s.responses[id][uid] = { uid, name, role, status, at: at(2 + i * 1.5), siteIds: [site], ...(note ? { note } : {}), ...(place ? { place } : {}), ...(needs ? { needs } : {}) };
  });
  s.classes[id] = {};
  sample.groups.filter(([site]) => inScope(site)).forEach(([siteId, className, present, total, pickup], i) => {
    const cid = `${siteId}__${className}`;
    s.classes[id][cid] = { id: cid, siteId, className, present, total, teacher: orgId === "ornek" ? "Sınıf öğretmeni" : "Birim sorumlusu", at: at(4 + i * 2), ...(pickup ? { pickup } : {}) };
  });
  save(s);
  return id;
}

export async function endEvent(_orgId: string, eid: string) {
  const s = load();
  const e = s.events.find((x) => x.id === eid);
  if (e) {
    e.active = false;
    e.endedAt = new Date().toISOString();
  }
  save(s);
}

export async function respond(
  _orgId: string,
  eid: string,
  p: { uid: string; name: string; role: Role; status: NabizStatus; note?: string; siteIds: string[]; place?: string; needs?: string[] },
) {
  const s = load();
  s.responses[eid] = s.responses[eid] ?? {};
  s.responses[eid][p.uid] = { uid: p.uid, name: p.name, role: p.role, status: p.status, at: new Date().toISOString(), siteIds: p.siteIds, ...(p.note ? { note: p.note } : {}), ...(p.place ? { place: p.place } : {}), ...(p.needs?.length ? { needs: p.needs } : {}) };
  save(s);
}

export async function reportClass(_orgId: string, eid: string, r: Omit<ClassReport, "id" | "at">) {
  const s = load();
  const id = `${r.siteId}__${r.className}`.replace(/[\/\s]+/g, "_");
  s.classes[eid] = s.classes[eid] ?? {};
  s.classes[eid][id] = { ...r, id, at: new Date().toISOString() };
  save(s);
}

export function resetDemoNabiz() {
  save({ events: [], responses: {}, classes: {} });
}

/** Tanıtım kurumunun Nabız listesi: örnek kişiler (bazıları hiç cevap vermez). */
export async function roster(orgId: string) {
  const sample = SAMPLE[orgId] ?? SAMPLE.ornek;
  return sample.people.map(([name, role, site], i) => ({ uid: `ornek-${i}`, name, role, siteIds: [site], classes: [] as string[] }));
}
