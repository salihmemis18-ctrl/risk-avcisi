"use client";

import { demoActive } from "@/data/mode";
import { firebase } from "@/data/firebase-repo";

async function headers(): Promise<Record<string, string>> {
  const h: Record<string, string> = { "content-type": "application/json" };
  if (demoActive()) {
    h["x-ra-demo"] = "1";
    return h;
  }
  const user = firebase().auth.currentUser;
  if (user) h.authorization = `Bearer ${await user.getIdToken()}`;
  return h;
}

async function fail(res: Response): Promise<never> {
  const body = await res.json().catch(() => null);
  throw new Error(body?.error ?? "Yapay zekâ şu an cevap veremedi.");
}

/** Akışlı metin: her parça geldikçe onText çağrılır, tüm metni döndürür. */
export async function streamAI(path: string, body: unknown, onText: (all: string) => void, signal?: AbortSignal): Promise<string> {
  const res = await fetch(`/api/siper/${path}`, { method: "POST", headers: await headers(), body: JSON.stringify(body), signal });
  if (!res.ok || !res.body) return fail(res);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let all = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    all += dec.decode(value, { stream: true });
    onText(all);
  }
  if (!all.trim()) throw new Error("Yapay zekâ boş cevap döndü. Biraz sonra tekrar deneyin.");
  return all;
}

export async function postAI<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`/api/siper/${path}`, { method: "POST", headers: await headers(), body: JSON.stringify(body) });
  if (!res.ok) return fail(res);
  return (await res.json()) as T;
}
