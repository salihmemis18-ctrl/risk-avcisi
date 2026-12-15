// SİPER Asistan: kurum verisiyle sohbet (akış).
import { streamText, type ModelMessage } from "ai";
import { aiError, BASE_RULES, caller, clip, json, limited, MODEL_FAST } from "@/server/ai";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const c = await caller(req);
  if (c instanceof Response) return c;
  const stop = limited(c, "sohbet");
  if (stop) return stop;
  const body = await req.json().catch(() => null);
  const context = clip(body?.context);
  const raw: unknown[] = Array.isArray(body?.messages) ? body.messages.slice(-12) : [];
  const messages: ModelMessage[] = raw
    .filter((m): m is { role: string; content: string } => !!m && typeof (m as { content?: unknown }).content === "string")
    .map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content.slice(0, 2000) }));
  if (!messages.length || messages[messages.length - 1].role !== "user") return json({ error: "Soru boş." }, 400);
  try {
    const result = streamText({
      model: MODEL_FAST,
      instructions: `${BASE_RULES}\n\nGörevin: kullanıcının sorusunu aşağıdaki kurum verisine göre cevaplamak. Önceliklendirme sorulursa kritik bulgular, risk zincirleri ve kopuk senaryolar önce gelir. Cevabı 180 kelimeyi geçirme, gerekirse "devam edeyim mi?" de.\n\nKURUM VERİSİ:\n${context}`,
      messages,
      maxOutputTokens: 900,
      onError: ({ error }) => console.error("[siper-ai] sohbet", error),
    });
    return result.toTextStreamResponse();
  } catch (e) {
    return aiError(e);
  }
}
