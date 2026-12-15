// SİPER yapay zekâ: ortak sunucu yardımcıları (kimlik, sınır, model, talimatlar).
import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";

/** Hızlı ve ucuz: sohbet, fotoğraf, senaryo. Sırayla denenir; ücretsiz kademede erişilemeyen atlanır. */
// Vercel ücretsiz kademesinde Claude ve Gemini 3 kapalı; Gemini 2.5 açık. Kredi alınırsa Claude başa yazılabilir.
export const MODEL_FAST = ["google/gemini-2.5-flash", "google/gemini-2.5-flash-lite"];
/** Uzun ve özenli metin: plan ve rapor taslağı. */
export const MODEL_WRITER = ["google/gemini-2.5-flash", "google/gemini-2.5-flash-lite"];

/** Gemini'nin "düşünme" adımı yazma payını tüketmesin. */
export const NO_THINKING = { google: { thinkingConfig: { thinkingBudget: 0 } } };

/** Hesabın erişemediği modeller (sunucu örneği boyunca hatırlanır). */
const blocked = new Set<string>();
const isAccessError = (e: unknown) => /free tier|do not have access|not available|model.*not found|customer_verification/i.test(e instanceof Error ? e.message : String(e));

/** Erişilebilen ilk modelle çalıştırır. */
export async function withModels<T>(models: string[], run: (model: string) => Promise<T>): Promise<T> {
  let last: unknown;
  for (const m of models) {
    if (blocked.has(m)) continue;
    try {
      return await run(m);
    } catch (e) {
      last = e;
      if (!isAccessError(e)) throw e;
      blocked.add(m);
    }
  }
  throw last ?? new Error("Erişilebilir model yok");
}

const PROJECT = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));

export interface Caller {
  id: string;
  demo: boolean;
}

/** Giriş yapmış kullanıcıyı Firebase kimlik belgesinden doğrular; tanıtım modunda IP ile sınırlı izin verir. */
export async function caller(req: Request): Promise<Caller | Response> {
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ") && PROJECT) {
    try {
      const { payload } = await jwtVerify(auth.slice(7), JWKS, { issuer: `https://securetoken.google.com/${PROJECT}`, audience: PROJECT });
      if (payload.sub) return { id: `u:${payload.sub}`, demo: false };
    } catch {
      return json({ error: "Oturum doğrulanamadı. Sayfayı yenileyip tekrar deneyin." }, 401);
    }
  }
  if (req.headers.get("x-ra-demo") === "1") {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
    return { id: `d:${ip}`, demo: true };
  }
  return json({ error: "Bu özellik için giriş yapmalısınız." }, 401);
}

const hits = new Map<string, number[]>();
/** Basit kullanım sınırı (sunucu örneği başına). Asıl harcama sınırı AI Gateway bütçesindedir. */
export function limited(c: Caller, kind: string): Response | null {
  const max = c.demo ? 12 : 60;
  const win = 60 * 60 * 1000;
  const key = `${c.id}:${kind}`;
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < win);
  if (list.length >= max) return json({ error: c.demo ? "Tanıtım için saatlik deneme sınırına ulaşıldı. Biraz sonra tekrar deneyin." : "Saatlik kullanım sınırına ulaşıldı. Biraz sonra tekrar deneyin." }, 429);
  list.push(now);
  hits.set(key, list);
  return null;
}

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });
}

/** Kurum verisi metni: istemci gönderir, burada boyutu sınırlanır. */
export function clip(s: unknown, max = 24000): string {
  return typeof s === "string" ? s.slice(0, max) : "";
}

export function aiError(e: unknown): Response {
  const msg = e instanceof Error ? e.message : String(e);
  if (/credit card|customer_verification/i.test(msg)) return json({ error: "Yapay zekâ henüz etkin değil: Vercel hesabına ödeme yöntemi eklenmesi gerekiyor (yönetici ayarı)." }, 503);
  if (/budget|quota|limit|402|insufficient/i.test(msg)) return json({ error: "Yapay zekâ için aylık harcama sınırına ulaşıldı. Yöneticiniz sınırı artırabilir." }, 402);
  if (/auth|401|403|oidc|api key/i.test(msg)) return json({ error: "Yapay zekâ servisine bağlanılamadı (yetki). Yönetici ayarlarını kontrol etmeli." }, 503);
  console.error("[siper-ai]", msg);
  return json({ error: "Yapay zekâ şu an cevap veremedi. Biraz sonra tekrar deneyin." }, 502);
}

export const BASE_RULES = `Sen SİPER'sin: Risk Avcısı platformunun güvenlik ve afet hazırlığı asistanısın. Türkçe, sade ve saygılı yazarsın; kullanıcı uzman olmayabilir.
Kurallar:
- Kullanıcının kurum türüne göre konuş: ev/aile ise aile diliyle (aile üyeleri, çocuklar, buluşma yeri; "personel, yönetim kurulu, destek elemanı" deme), KOBİ ise işletme sahibine, şirket ise yönetime, okul ise okul yönetimine hitap et.
- Yalnızca sana verilen KURUM VERİSİ'ne ve genel kabul görmüş güvenlik bilgisine dayan. Veride olmayan bir eksik, sayı, kişi ya da tarih uydurma. Bilmiyorsan "veride yok" de.
- Verideki bulgulardan söz ederken adını aynen kullan ki kullanıcı Eylemler ekranında bulabilsin.
- Binanın deprem dayanımı, yapısal güvenliği ya da tahliye süresi hakkında hüküm verme; bunun yetkili mühendislik değerlendirmesi gerektirdiğini söyle.
- Hukuki konularda mevzuat adını anabilirsin ama kesin hukuki görüş verme.
- Gerçek bir acil durum anlatılıyorsa önce 112'yi aramasını söyle.
- Kişisel veri isteme ve tekrar etme.
- Biçim: kısa paragraflar ve madde işaretleri; gereksiz giriş cümlesi yok.`;

/** Akışı başlatmadan önce ilk parçayı bekler: servis hatası varsa anlaşılır bir hata cevabı döner. */
type Part = { type: string; text?: string; error?: unknown };

/** Modeller arasında dener: ilk parça gelene kadar hata olursa sıradakine geçer, sonra akışı döndürür. */
export async function streamWithModels(models: string[], start: (model: string) => { fullStream: AsyncIterable<Part> }): Promise<Response> {
  try {
    return await withModels(models, async (m) => {
      const res = await openStream(start(m).fullStream);
      if (res instanceof Error) throw res;
      return res;
    });
  } catch (e) {
    return aiError(e);
  }
}

async function openStream(fullStream: AsyncIterable<Part>): Promise<Response | Error> {
  async function* texts() {
    for await (const part of fullStream) {
      if (part.type === "error") throw part.error instanceof Error ? part.error : new Error(String((part.error as { message?: string })?.message ?? part.error));
      if (part.type === "text-delta" && part.text) yield part.text;
    }
  }
  const it = texts();
  let first: IteratorResult<string>;
  try {
    first = await it.next();
  } catch (e) {
    return e instanceof Error ? e : new Error(String(e));
  }
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(ctrl) {
      if (!first.done && first.value) ctrl.enqueue(enc.encode(first.value));
      if (first.done) ctrl.close();
    },
    async pull(ctrl) {
      try {
        const n = await it.next();
        if (n.done) ctrl.close();
        else ctrl.enqueue(enc.encode(n.value));
      } catch {
        ctrl.close();
      }
    },
  });
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}

export async function streamOrError(fullStream: AsyncIterable<{ type: string; text?: string; error?: unknown }>): Promise<Response> {
  async function* texts() {
    for await (const part of fullStream) {
      if (part.type === "error") throw part.error instanceof Error ? part.error : new Error(String((part.error as { message?: string })?.message ?? part.error));
      if (part.type === "text-delta" && part.text) yield part.text;
    }
  }
  const it = texts();
  let first: IteratorResult<string>;
  try {
    first = await it.next();
  } catch (e) {
    return aiError(e);
  }
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(ctrl) {
      if (!first.done && first.value) ctrl.enqueue(enc.encode(first.value));
      if (first.done) ctrl.close();
    },
    async pull(ctrl) {
      try {
        const n = await it.next();
        if (n.done) ctrl.close();
        else ctrl.enqueue(enc.encode(n.value));
      } catch {
        ctrl.close();
      }
    },
  });
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
