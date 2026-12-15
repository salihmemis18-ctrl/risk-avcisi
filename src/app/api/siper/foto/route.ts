// Fotoğraftan risk tespiti: değerlendiriciye öneri verir, kararı o verir.
import { generateText, Output } from "ai";
import { z } from "zod";
import { aiError, BASE_RULES, caller, json, limited, MODEL_FAST, withModels, NO_THINKING } from "@/server/ai";

export const runtime = "nodejs";
export const maxDuration = 60;

const schema = z.object({
  uygun: z.boolean().describe("Fotoğraf bu soruyu değerlendirmeye uygun mu (ilgili yeri/ekipmanı gösteriyor mu)"),
  durum: z.enum(["uygun", "kismen", "uygun_degil", "belirsiz"]).describe("Fotoğrafa göre önerilen cevap"),
  guven: z.enum(["dusuk", "orta", "yuksek"]),
  gorulen: z.string().describe("Fotoğrafta görülen, soruyla ilgili somut şeyler; 1-2 cümle"),
  gerekce: z.string().describe("Neden bu cevabı önerdiğin; 1-2 cümle"),
  not: z.string().describe("Değerlendiricinin not alanına yazılabilecek kısa bulgu cümlesi; sorun yoksa boş"),
  kontrol: z.string().describe("Fotoğraftan anlaşılamayan, yerinde ayrıca kontrol edilmesi gereken şey; yoksa boş"),
  kisiVar: z.boolean().describe("Fotoğrafta tanınabilir bir insan yüzü var mı"),
});

export async function POST(req: Request) {
  const c = await caller(req);
  if (c instanceof Response) return c;
  const stop = limited(c, "foto");
  if (stop) return stop;
  const body = await req.json().catch(() => null);
  const photo: string = typeof body?.photo === "string" ? body.photo : "";
  const m = photo.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!m || photo.length > 1_600_000) return json({ error: "Fotoğraf okunamadı." }, 400);
  const question = String(body?.question ?? "").slice(0, 400);
  const look = String(body?.look ?? "").slice(0, 600);
  try {
    const { output } = await withModels(MODEL_FAST, (model) => generateText({
      model,
      instructions: `${BASE_RULES}\n\nGörevin: saha taramasında çekilen fotoğrafa bakıp verilen soru için değerlendiriciye ÖNERİ vermek. Fotoğrafta görünmeyen şeyi görmüş gibi yapma; emin değilsen "belirsiz" de ve neyin yerinde kontrol edilmesi gerektiğini yaz. Kişileri tanımlamaya ya da tarif etmeye çalışma.`,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: `Soru: ${question}\nNeye bakılmalı: ${look}\nFotoğrafı bu soru için değerlendir.` },
            { type: "file", mediaType: m[1], data: m[2] },
          ],
        },
      ],
      output: Output.object({ schema }),
      providerOptions: NO_THINKING,
      maxOutputTokens: 1200,
    }));
    return json(output);
  } catch (e) {
    return aiError(e);
  }
}
