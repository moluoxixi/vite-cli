/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_CODE: string
  readonly VITE_APP_TITLE: string
  readonly VITE_APP_PORT: string
  readonly VITE_APP_VERSION: string
  readonly VITE_APP_ENV: string
  readonly VITE_API_BASE_URL: string
  readonly VITE_TIMEOUT?: string
}
