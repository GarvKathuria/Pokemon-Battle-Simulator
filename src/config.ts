// Central config. Values come from .env / Vercel env vars (VITE_*),
// falling back to the original hardcoded values so the app works out of the box.
const env = import.meta.env;

export const WS_URL = env.VITE_WS_URL || "ws://localhost:3001";

export const SUPA_URL = env.VITE_SUPABASE_URL || "https://hoqsdlpsqdtpvskbfafh.supabase.co";
export const SUPA_KEY = env.VITE_SUPABASE_KEY || "sb_publishable_-4k_spf5R3kfRVDWzF_38w_LMkv4ES2";

export const GOOGLE_CLIENT_ID =
  env.VITE_GOOGLE_CLIENT_ID || "661351244640-gnpaf4cejj9uoeg4q4h86uk0ghq2ena8.apps.googleusercontent.com";

export const EMAILJS_SERVICE_ID = env.VITE_EMAILJS_SERVICE_ID || "service_hjpc4ci";
export const EMAILJS_TEMPLATE_ID = env.VITE_EMAILJS_TEMPLATE_ID || "template_y5vlzuf";
