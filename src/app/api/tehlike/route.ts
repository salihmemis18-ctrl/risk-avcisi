// Konum tehlikesi: ThinkHazard (GFDRR) sınıflandırılmış seviyeleri, CC BY.
// Tarayıcıdan doğrudan çağrılamadığı (CORS) için sunucuda aracılık ediyoruz. Sonuç 1 gün önbellekte.

import { NextResponse } from "next/server";
import { foldTr, HAZARD_ORDER } from "@/core/hazards";
import type { HazardCode, HazardLevel } from "@/core/types";

const BASE = "https://thinkhazard.org/en";
const DAY = 60 * 60 * 24;

interface Division {
  code: number;
  admin0: string;
  admin1?: string;
  admin2?: string;
}

const same = (a?: string, b?: string) => !!a && !!b && foldTr(a).toLowerCase() === foldTr(b).toLowerCase();

async function search(q: string): Promise<Division[]> {
  const r = await fetch(`${BASE}/administrativedivision?q=${encodeURIComponent(q)}`, { next: { revalidate: DAY } });
  if (!r.ok) throw new Error(`search ${r.status}`);
  const j = (await r.json()) as { data?: Division[] };
  return (j.data ?? []).filter((d) => d.admin0 === "Turkey");
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const ilce = (url.searchParams.get("ilce") ?? "").slice(0, 60);
  const il = (url.searchParams.get("il") ?? "").slice(0, 60);
  if (!ilce && !il) return NextResponse.json({ error: "İl ya da ilçe yazın." }, { status: 400 });

  try {
    let hit: Division | undefined;
    if (ilce) {
      const list = await search(foldTr(ilce));
      hit = list.find((d) => same(d.admin2, ilce) && (!il || same(d.admin1, il))) ?? list.find((d) => same(d.admin2, ilce));
    }
    const fallback = !hit && !!ilce;
    if (!hit && il) {
      const list = await search(foldTr(il));
      hit = list.find((d) => same(d.admin1, il) && !d.admin2);
    }
    if (!hit) return NextResponse.json({ error: "Bu il ya da ilçe ThinkHazard'da bulunamadı. Yazımı kontrol edin." }, { status: 404 });

    const r = await fetch(`${BASE}/report/${hit.code}.json`, { next: { revalidate: DAY } });
    if (!r.ok) throw new Error(`report ${r.status}`);
    const rows = (await r.json()) as { hazardtype: { mnemonic: string }; hazardlevel: { mnemonic: string } }[];
    const levels: Partial<Record<HazardCode, HazardLevel>> = {};
    for (const row of rows) {
      const code = row.hazardtype.mnemonic as HazardCode;
      if (HAZARD_ORDER.includes(code)) levels[code] = row.hazardlevel.mnemonic as HazardLevel;
    }
    return NextResponse.json(
      { code: hit.code, name: [hit.admin2, hit.admin1].filter(Boolean).join(", "), levels, fallback },
      { headers: { "Cache-Control": `public, s-maxage=${DAY}` } },
    );
  } catch {
    return NextResponse.json({ error: "Tehlike verisi şu an alınamadı. Biraz sonra tekrar deneyin." }, { status: 502 });
  }
}
