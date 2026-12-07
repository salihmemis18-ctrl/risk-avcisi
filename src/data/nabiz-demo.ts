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

export function watchActive(_orgId: string, cb: (e: NabizEvent[]) => void) {
  return subscribe(() => cb(load().events.filter((e) => e.active)));
}
export function watchRecent(_orgId: string, cb: (e: NabizEvent[]) => void) {
  return subscribe(() => cb([...load().events].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, 10)));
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

const PEOPLE: [string, Role, string, NabizStatus, string?][] = [
  ["Ayşe Kaya", "staff", "kadikoy", "guvende"],
  ["Mehmet Demir", "staff", "kadikoy", "guvende"],
  ["Zeynep Arslan", "staff", "kadikoy", "guvende"],
  ["Hakan Yıldız", "site_admin", "kadikoy", "guvende"],
  ["Elif Şahin", "staff", "kadikoy", "yardim", "B blok 2. kat, merdivende düştü, bileği ağrıyor"],
  ["Burak Çelik", "staff", "atasehir", "guvende"],
  ["Selin Aydın", "staff", "atasehir", "guvende"],
  ["Murat Koç", "staff", "atasehir", "mahsur", "Spor salonu deposu, kapı sıkıştı. 2 öğrenci yanımda, iyiyiz"],
  ["Deniz Öztürk", "staff", "beylikduzu", "guvende"],
  ["Gül Erdem", "staff", "beylikduzu", "guvende"],
];
const CLASSES: [string, string, number, number, string?][] = [
  ["kadikoy", "3-B", 24, 24],
  ["kadikoy", "4-A", 21, 22, "1 öğrenci revirde, hemşireyle"],
  ["kadikoy", "5-C", 26, 26],
  ["atasehir", "2-A", 18, 20],
  ["beylikduzu", "1-B", 19, 19],
];

export async function startEvent(_orgId: string, p: { kind: NabizKind; title: string; siteIds: string[]; uid: string; name: string }) {
  const s = load();
  s.events.forEach((e) => {
    if (e.active) {
      e.active = false;
      e.endedAt = new Date().toISOString();
    }
  });
  const id = `demo-${Date.now()}`;
  const t0 = Date.now();
  const at = (sec: number) => new Date(t0 + sec * 1000).toISOString();
  const inScope = (site: string) => p.siteIds.length === 0 || p.siteIds.includes(site);
  s.events.push({ id, kind: p.kind, title: p.title, siteIds: p.siteIds, startedAt: at(0), startedBy: p.uid, startedByName: p.name, active: true });
  s.responses[id] = {};
  PEOPLE.filter(([, , site]) => inScope(site)).forEach(([name, role, site, status, note], i) => {
    const uid = `ornek-${i}`;
    s.responses[id][uid] = { uid, name, role, status, at: at(2 + i * 1.5), siteIds: [site], ...(note ? { note } : {}) };
  });
  s.classes[id] = {};
  CLASSES.filter(([site]) => inScope(site)).forEach(([siteId, className, present, total, pickup], i) => {
    const cid = `${siteId}__${className}`;
    s.classes[id][cid] = { id: cid, siteId, className, present, total, teacher: "Sınıf öğretmeni", at: at(4 + i * 2), ...(pickup ? { pickup } : {}) };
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
  p: { uid: string; name: string; role: Role; status: NabizStatus; note?: string; siteIds: string[] },
) {
  const s = load();
  s.responses[eid] = s.responses[eid] ?? {};
  s.responses[eid][p.uid] = { uid: p.uid, name: p.name, role: p.role, status: p.status, at: new Date().toISOString(), siteIds: p.siteIds, ...(p.note ? { note: p.note } : {}) };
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
