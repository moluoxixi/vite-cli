export default {
  id: 'react:sentry',
  main: {
    imports: ["import * as Sentry from '@sentry/react'"],
    setup: [
      `if (import.meta.env.VITE_SENTRY_DSN) {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.MODE,
    release: import.meta.env.VITE_APP_VERSION,
  })
}`,
    ],
  },
}
