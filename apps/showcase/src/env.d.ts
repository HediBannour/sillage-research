/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Adresse du Worker de packages/telemetry. Vide : mode démonstration. */
  readonly VITE_TELEMETRY_URL?: string;
}
