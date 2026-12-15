// Plan ve rapor taslağı (akış). Taslaktır: yetkili kişi gözden geçirip onaylar.
import { streamText } from "ai";
import { aiError, BASE_RULES, streamWithModels, caller, clip, json, limited, MODEL_FAST, MODEL_WRITER, NO_THINKING } from "@/server/ai";

export const runtime = "nodejs";
export const maxDuration = 120;

const ADAPT = `Dili verideki kurum türüne uydur. Ev/aile ise "kurum, yönetim kurulu, personel, destek elemanı" yerine aile dilini kullan: aile afet planı, aile üyeleri, çocuklar, buluşma yeri, il dışındaki irtibat kişisi; bölümleri bir ailenin uygulayabileceği kadar sade tut. KOBİ ise işletme sahibi ve çalışanlar; şirket ise yönetim, birim sorumluları ve çalışanlar; okul ise müdür, öğretmenler, öğrenciler ve veliler.`;

const KINDS: Record<string, string> = {
  plan: `Kurum için bir ACİL DURUM PLANI TASLAĞI yaz. Bölümler (Markdown başlıklarıyla): 1. Amaç ve kapsam, 2. Olası acil durumlar (kurum verisindeki konum ve senaryolara göre), 3. Görevler ve sorumluluklar (destek elemanı ekipleri; isim yerine "[Ad Soyad]" yer tutucusu), 4. Alarm ve haberleşme, 5. Tahliye ve toplanma, 6. Özel gereksinimli kişiler, 7. Olay sonrası yoklama ve aileleri bilgilendirme, 8. Tatbikat takvimi, 9. Planın bilinen eksikleri (kurum verisindeki açık bulgulardan; her birine "→ yapılacak" yaz). Verideki eksikleri planda gizleme; plan yazılı ama uygulanmıyorsa bunu belirt. En başa tek satırlık not: "Bu taslak Risk Avcısı SİPER tarafından tarama verisinden üretilmiştir; yetkili kişilerce gözden geçirilip onaylanmadan kullanılmamalıdır."`,
  rapor: `Karar veren kişi için (kurum türüne göre: okul müdürü ya da yönetim kurulu, şirket yönetimi, işletme sahibi ya da aile) 1-2 sayfalık bir ÖZET RAPOR yaz. Bölümler: Özet (3 cümle, puan ve hazırlık seviyesi), En önemli 5 risk (neden önemli, ne yapılmalı, kim), Risk zincirleri ve kopuk senaryolar, Önerilen 30 günlük eylem planı (madde madde, maliyeti düşük işler önce), Bütçe gerektiren işler, Sonuç. Rakamları yalnızca veriden al. En başa: "Bu rapor tarama verisinden otomatik üretilmiş bir taslaktır."`,
  tatbikat: `Kurumun gerçek eksiklerini sınayacak bir TATBİKAT SENARYOSU yaz: senaryo adı, amaç (hangi zayıf halkalar sınanacak), başlangıç anı, dakika dakika akış (00:00, 00:02…), gözlemcilerin kontrol listesi (en az 8 madde, verideki eksiklere bağlı), tatbikat sonrası değerlendirme soruları. Gerçekçi ama güvenli olsun; gerçek yangın, duman bombası gibi tehlikeli öğeler önermeden yaz.`,
};

export async function POST(req: Request) {
  const c = await caller(req);
  if (c instanceof Response) return c;
  const stop = limited(c, "taslak");
  if (stop) return stop;
  const body = await req.json().catch(() => null);
  const kind = String(body?.kind ?? "");
  if (!KINDS[kind]) return json({ error: "Bilinmeyen taslak türü." }, 400);
  try {
    return await streamWithModels(c.demo ? MODEL_FAST : MODEL_WRITER, (model) => streamText({
      model,
      instructions: `${BASE_RULES}\n\n${KINDS[kind]}\n\n${ADAPT}\n\nKURUM VERİSİ:\n${clip(body?.context)}`,
      prompt: "Taslağı şimdi yaz.",
      providerOptions: NO_THINKING,
      maxOutputTokens: c.demo ? 2500 : 5000,
    }));
  } catch (e) {
    return aiError(e);
  }
}
