export default {
  id: 'vue:sentry',
  main: {
    imports: ["import * as Sentry from '@sentry/vue'"],
    appSetup: [
      `if (import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({
    app,
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.MODE,
    release: import.meta.env.VITE_APP_VERSION,
  })
}`,
    ],
    appSetupWithStore: [
      `if (import.meta.env.VITE_SENTRY_DSN) {
  store.use(Sentry.createSentryPiniaPlugin())
}`,
    ],
  },
}
