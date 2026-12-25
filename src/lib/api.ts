/** Posts to our own API. Never throws: the caller always gets a sentence to show. */
export type Result<T> = { ok: true; data: T } | { ok: false; error: string; fields: Record<string, string>; status: number };
export async function send<T = unknown>(url: string, body: unknown, method = "POST"): Promise<Result<T>> {
  try {
    const form = body instanceof FormData;
    const r = await fetch(url, { method, headers: form ? undefined : { "content-type": "application/json" }, body: form ? body : JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    return r.ok ? { ok: true, data: d as T } : { ok: false, error: d.error ?? "That did not work. Try again.", fields: d.fields ?? {}, status: r.status };
  } catch {
    return { ok: false, error: "No connection. Check your internet and try again.", fields: {}, status: 0 };
  }
}
