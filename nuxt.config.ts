import { execFileSync } from 'node:child_process'

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "connect-src 'self' https:",
  "font-src 'self' data:",
  "form-action 'self' https:",
  "frame-ancestors 'none'",
  "img-src 'self' data: blob: https:",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  'upgrade-insecure-requests',
].join('; ')

const SECURITY_HEADERS = {
  'permissions-policy': 'camera=(), geolocation=(), microphone=(), payment=()',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
}

const SITE_URL = 'https://time-tracker.space'
const OG_IMAGE_URL = `${SITE_URL}/og-image.png`
const OG_IMAGE_ALT = 'Time Tracker: Track your time, locally or on ATproto.'

const DESCRIPTION = 'Track the time you spend on your projects, locally or on your own ATproto repository.'

function buildCommit(): string {
  if (process.env.COMMIT_REF) return process.env.COMMIT_REF
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
  } catch {
    return ''
  }
}

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  ssr: true,

  devServer: { host: '127.0.0.1' },

  modules: ['@nuxt/ui', '@vueuse/nuxt', '@vite-pwa/nuxt'],

  css: ['~/assets/css/main.css'],

  ui: { fonts: false },

  icon: {
    clientBundle: { scan: { globInclude: ['app/**/*.{vue,ts}'] } },
    customCollections: [{ prefix: 'time-tracker', dir: './app/assets/icons' }],
  },

  runtimeConfig: { public: { commit: buildCommit() } },

  experimental: { checkOutdatedBuildInterval: false },

  routeRules: {
    '/app-shell': { prerender: true, ssr: false },
    '/**': {
      headers:
        process.env.NODE_ENV === 'production'
          ? { ...SECURITY_HEADERS, 'content-security-policy': CONTENT_SECURITY_POLICY }
          : SECURITY_HEADERS,
    },
  },

  colorMode: {
    fallback: 'dark',
    preference: 'system',
    storageKey: 'time-tracker-color-mode',
  },

  app: {
    head: {
      title: 'Time Tracker',
      htmlAttrs: { lang: 'en' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: DESCRIPTION },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Time Tracker' },
        { property: 'og:title', content: 'Time Tracker' },
        { property: 'og:description', content: DESCRIPTION },
        { property: 'og:image', content: OG_IMAGE_URL },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: OG_IMAGE_ALT },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:image', content: OG_IMAGE_URL },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'Time Tracker' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
        { name: 'theme-color', content: '#ffffff', media: '(prefers-color-scheme: light)' },
        { name: 'theme-color', content: '#000000', media: '(prefers-color-scheme: dark)' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      ],
    },
  },

  pwa: {
    registerType: 'prompt',
    injectRegister: false,
    client: { registerPlugin: false },
    manifest: {
      id: '/',
      name: 'Time Tracker',
      short_name: 'Time Tracker',
      description: 'Track the time you spend on your projects.',
      theme_color: '#000000',
      background_color: '#000000',
      display: 'standalone',
      start_url: '/',
      scope: '/',
      categories: ['productivity'],
      icons: [
        { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        { src: '/pwa-monochrome-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'monochrome' },
      ],
    },
    workbox: {
      navigateFallback: null,
      globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
      runtimeCaching: [
        {
          urlPattern: ({ request, url }) =>
            request.mode === 'navigate' && !/^\/(?:api|\.netlify)\/|^\/oauth-client-metadata\.json$/.test(url.pathname),
          handler: async ({ request }) => {
            const shell = () => caches.match('/app-shell', { ignoreSearch: true })
            const reloading =
              (request as Request & { isReloadNavigation?: boolean }).isReloadNavigation === true ||
              request.cache === 'no-cache' ||
              request.cache === 'reload'
            if (reloading) {
              const network = fetch(request)
              const timeout = new Promise<undefined>((resolve) => setTimeout(resolve, 4000))
              const response = await Promise.race([network, timeout]).catch(() => undefined)
              if (response && response.status < 500) return response
              return (await shell()) ?? network
            }
            return (await shell()) ?? fetch(request)
          },
        },
        {
          urlPattern: /\/api\/_nuxt_icon\//,
          handler: 'StaleWhileRevalidate',
          options: { cacheName: 'time-tracker-icons', expiration: { maxEntries: 100 } },
        },
      ],
      clientsClaim: true,
      sourcemap: false,
    },
    devOptions: {
      enabled: false,
      type: 'module',
    },
  },

  typescript: {
    tsConfig: {
      compilerOptions: {
        noUncheckedIndexedAccess: true,
      },
    },
  },
})
