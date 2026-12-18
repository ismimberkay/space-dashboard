/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_LL_DEV?: string;
  readonly VITE_CELESTRAK_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
