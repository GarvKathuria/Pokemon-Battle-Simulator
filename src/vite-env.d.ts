/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_WS_URL?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_KEY?: string;
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  readonly VITE_EMAILJS_SERVICE_ID?: string;
  readonly VITE_EMAILJS_TEMPLATE_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** Third-party SDKs loaded via <script> tags in index.html. */
interface Window {
  emailjs?: {
    send: (serviceId: string, templateId: string, params: Record<string, unknown>) => Promise<unknown>;
  };
  google?: {
    accounts?: {
      id?: {
        initialize: (config: Record<string, unknown>) => void;
        renderButton: (el: HTMLElement, options: Record<string, unknown>) => void;
        prompt: () => void;
      };
    };
  };
  webkitAudioContext?: typeof AudioContext;
}
