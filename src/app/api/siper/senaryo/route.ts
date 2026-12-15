// Senaryo anlatıcısı: olayı kurumun gerçek eksikleriyle anlatır (akış).
import { streamText } from "ai";
import { aiError, BASE_RULES, caller, clip, limited, MODEL_FAST } from "@/server/ai";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const c = await caller(req);
  if (c instanceof Response) return c;
  const stop = limited(c, "senaryo");
  if (stop) return stop;
  const body = await req.json().catch(() => null);
  try {
    const result = streamText({
      model: MODEL_FAST,
      instructions: `${BASE_RULES}\n\nGörevin: aşağıdaki SENARYO SONUCU'nu kurumun yöneticisine kısa, akılda kalıcı bir anlatıyla canlandırmak. Önce 4-6 kısa paragrafta olayı zaman sırasıyla anlat (ör. "09:42 — ..."); kopuk ve zayıf adımlarda veride yazan eksiğin o anda ne soruna yol açacağını göster, sağlam adımlarda işlerin nasıl yolunda gittiğini. Abartma, korku dili kullanma, ölüm/yaralı sayısı verme. Sonra "Bu senaryoyu güçlendirmek için" başlığıyla en fazla 4 somut iş yaz.\n\nSENARYO SONUCU:\n${clip(body?.scenario, 8000)}\n\nKURUM VERİSİ (özet):\n${clip(body?.context, 8000)}`,
      prompt: "Anlat.",
      maxOutputTokens: 1100,
      onError: ({ error }) => console.error("[siper-ai] senaryo", error),
    });
    return result.toTextStreamResponse();
  } catch (e) {
    return aiError(e);
  }
}
