// SİPER yapay zekâ: ortak sunucu yardımcıları (kimlik, sınır, model, talimatlar).
import "server-only";
import { createRemoteJWKSet, jwtVerify } from "jose";

/** Hızlı ve ucuz: sohbet, fotoğraf, senaryo. */
export const MODEL_FAST = "anthropic/claude-haiku-5.5";
/** Uzun ve özenli metin: plan ve rapor taslağı. */
export const MODEL_WRITER = "anthropic/claude-sonnet-5.5";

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
  if (/budget|quota|limit|402|insufficient/i.test(msg)) return json({ error: "Yapay zekâ için aylık harcama sınırına ulaşıldı. Yöneticiniz sınırı artırabilir." }, 402);
  if (/auth|401|403|oidc|api key/i.test(msg)) return json({ error: "Yapay zekâ servisine bağlanılamadı (yetki). Yönetici ayarlarını kontrol etmeli." }, 503);
  console.error("[siper-ai]", msg);
  return json({ error: "Yapay zekâ şu an cevap veremedi. Biraz sonra tekrar deneyin." }, 502);
}

export const BASE_RULES = `Sen SİPER'sin: Risk Avcısı platformunun güvenlik ve afet hazırlığı asistanısın. Türkçe, sade ve saygılı yazarsın; kullanıcı uzman olmayabilir.
Kurallar:
- Yalnızca sana verilen KURUM VERİSİ'ne ve genel kabul görmüş güvenlik bilgisine dayan. Veride olmayan bir eksik, sayı, kişi ya da tarih uydurma. Bilmiyorsan "veride yok" de.
- Verideki bulgulardan söz ederken adını aynen kullan ki kullanıcı Eylemler ekranında bulabilsin.
- Binanın deprem dayanımı, yapısal güvenliği ya da tahliye süresi hakkında hüküm verme; bunun yetkili mühendislik değerlendirmesi gerektirdiğini söyle.
- Hukuki konularda mevzuat adını anabilirsin ama kesin hukuki görüş verme.
- Gerçek bir acil durum anlatılıyorsa önce 112'yi aramasını söyle.
- Kişisel veri isteme ve tekrar etme.
- Biçim: kısa paragraflar ve madde işaretleri; gereksiz giriş cümlesi yok.`;
