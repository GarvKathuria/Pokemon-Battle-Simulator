/**
 * All keys come from environment variables. Locally: a `.env` file (git-ignored).
 * In production: Vercel → Project → Settings → Environment Variables.
 * Every feature that needs a key switches itself off cleanly when the key is missing.
 */
const env = import.meta.env;
const read = (v: string | undefined) => (v ?? "").trim();

export const SUPA_URL = read(env.VITE_SUPABASE_URL);
export const SUPA_KEY = read(env.VITE_SUPABASE_KEY);
export const GOOGLE_CLIENT_ID = read(env.VITE_GOOGLE_CLIENT_ID);
export const EMAILJS_SERVICE_ID = read(env.VITE_EMAILJS_SERVICE_ID);
export const EMAILJS_TEMPLATE_ID = read(env.VITE_EMAILJS_TEMPLATE_ID);
export const EMAILJS_PUBLIC_KEY = read(env.VITE_EMAILJS_PUBLIC_KEY);

/** Multiplayer server — not a key; only used once multiplayer ships. */
export const WS_URL = read(env.VITE_WS_URL) || "ws://localhost:3001";

export const HAS_SUPABASE = !!(SUPA_URL && SUPA_KEY);
export const HAS_GOOGLE = !!GOOGLE_CLIENT_ID;
export const HAS_EMAILJS = !!(EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID && EMAILJS_PUBLIC_KEY);

/** Logs which env vars are missing, so a misconfigured deploy is obvious in the console. */
export function reportMissingEnv(): void {
  const missing = Object.entries({
    VITE_SUPABASE_URL: SUPA_URL,
    VITE_SUPABASE_KEY: SUPA_KEY,
    VITE_GOOGLE_CLIENT_ID: GOOGLE_CLIENT_ID,
    VITE_EMAILJS_SERVICE_ID: EMAILJS_SERVICE_ID,
    VITE_EMAILJS_TEMPLATE_ID: EMAILJS_TEMPLATE_ID,
    VITE_EMAILJS_PUBLIC_KEY: EMAILJS_PUBLIC_KEY,
  })
    .filter(([, v]) => !v)
    .map(([k]) => k);
  if (missing.length) console.warn(`[config] Missing env vars (features disabled): ${missing.join(", ")}`);
}
