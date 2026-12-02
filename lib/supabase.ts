import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** fetch بمهلة قصيرة حتى لا تتجمد الطلبات إذا تعذّر الوصول إلى Supabase */
const timedFetch: typeof fetch = (input, init) =>
  fetch(input, { ...(init ?? {}), signal: init?.signal ?? AbortSignal.timeout(4000) });

/**
 * عميل Supabase للاستخدام داخل السيرفر فقط (service role).
 * لا يُستورد أبداً في مكوّنات "use client".
 */
let cached: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY;

  if (!url || !key) return null;

  if (!cached) {
    cached = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { 'x-application-name': 'menaflow-gemini-chat' }, fetch: timedFetch },
    });
  }
  return cached;
}


/**
 * قاطع دائرة بسيط: إذا فشل الاتصال بـ Supabase مرة، نتوقف عن محاولته لمدة دقيقة
 * حتى لا تتأخر الطلبات أو تتعطل تجربة المستخدم.
 */
let degradedUntil = 0;

export function db(): SupabaseClient | null {
  const client = getSupabaseAdmin();
  if (!client) return null;
  if (Date.now() < degradedUntil) return null;
  return client;
}

export function markDbFailure(): void {
  degradedUntil = Date.now() + 60_000;
}


/**
 * تنفيذ استعلام مع مهلة صارمة. supabase-js يعيد المحاولة تلقائياً عند فشل الشبكة،
 * وقد يتأخر ثوانٍ طويلة؛ لذا نسبق الاستعلام بمهلة ونُسجّل تعطّل الاتصال.
 */
export async function dbCall<T>(
  fn: (client: SupabaseClient) => PromiseLike<T>,
  ms = 2200
): Promise<{ data: T | null; ok: boolean }> {
  const client = db();
  if (!client) return { data: null, ok: false };

  try {
    const data = await Promise.race([
      Promise.resolve(fn(client)),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('DB_TIMEOUT')), ms))
    ]);
    return { data, ok: true };
  } catch (err) {
    console.warn('[supabase] unavailable:', err instanceof Error ? err.message : err);
    markDbFailure();
    return { data: null, ok: false };
  }
}

export function supabaseEnabled(): boolean {
  return getSupabaseAdmin() !== null;
}
