// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  // Internal operations tool — run as an SPA so cookie-based auth stays simple
  // (Nitro still serves the /api routes and the static client).
  ssr: false,
  devtools: { enabled: true },
  modules: ['@nuxtjs/tailwindcss'],
  // Use our stylesheet (brand layers + component classes) as Tailwind's entry.
  tailwindcss: {
    cssPath: '~/assets/css/main.css',
    configPath: 'tailwind.config.js',
  },
  runtimeConfig: {
    // Server-only secret used to encrypt the session cookie.
    sessionPassword: process.env.NUXT_SESSION_PASSWORD || 'dev-only-padea-session-secret-change-me-please-32',
    public: {
      appName: 'Padea Operations',
    },
  },
  app: {
    head: {
      title: 'Padea Operations',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      ],
    },
  },
  nitro: {
    // Bundle the Prisma client correctly for the Nitro server build.
    moduleSideEffects: ['@prisma/client'],
  },
})
