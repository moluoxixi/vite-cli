export default {
  id: 'common:sentry',
  vite: {
    imports: ["import { sentryVitePlugin } from '@sentry/vite-plugin'"],
    plugins: [
      `const uploadSourcemaps = Boolean(
  mode === 'production' && env.SENTRY_AUTH_TOKEN && env.SENTRY_ORG && env.SENTRY_PROJECT,
)
if (uploadSourcemaps) {
  plugins.push(sentryVitePlugin({
    authToken: env.SENTRY_AUTH_TOKEN,
    org: env.SENTRY_ORG,
    project: env.SENTRY_PROJECT,
    release: { name: env.VITE_APP_VERSION },
    sourcemaps: { filesToDeleteAfterUpload: ['./dist/**/*.map'] },
    telemetry: false,
  }))
}`,
    ],
    buildOptions: ["sourcemap: uploadSourcemaps ? 'hidden' : false,"],
  },
}
