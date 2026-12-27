import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import type { ManifestOptions } from 'vite-plugin-pwa'
import { pf2eJsonSlim } from './vite-plugins/pf2e-json-slim'
import { IT_TRANSLATIONS_MAX_ENTRIES, creatureChunkName, creatureTextsCompact } from './vite-plugins/creature-texts-compact'
import { chunkCycleGuard } from './vite-plugins/chunk-cycles'
import { diceBoxLifecycle } from './vite-plugins/dice-box-lifecycle'

// Web app manifest (exported so pwaManifest.test.ts can check the generated fields).
export const pwaManifest: Partial<ManifestOptions> = {
  // Stable identity: same value the browser derived from start_url until now, so installed apps keep their identity.
  id: '/',
  name: 'Pathfinder 2e Character Builder',
  short_name: 'PF2e Builder',
  description: 'Crea e gestisci i tuoi personaggi Pathfinder 2e',
  lang: 'it',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#020617',
  theme_color: '#020617',
  // Share links (/?share=… or /#share=…) must open in the installed app. `scope` already makes Chrome on Android
  // register WebAPK intent filters for the whole origin; `handle_links: preferred` asks desktop Chromium to capture
  // in-scope links too; `launch_handler` makes an already open window navigate to the link (unknown values and
  // members are ignored by other browsers, the array falls back to 'auto').
  handle_links: 'preferred',
  launch_handler: { client_mode: ['navigate-existing', 'auto'] },
  icons: [
    { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
  ],
}

// Workbox plugin object for the runtime routes. Written as a self-contained object literal: workbox-build serializes it into sw.js.
const onlyJavaScriptResponses = {
  cacheWillUpdate: async ({ response }: { response: Response }) =>
    response && response.status === 200 && /javascript/i.test(response.headers.get('content-type') ?? '') ? response : null,
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    pf2eJsonSlim(),
    diceBoxLifecycle(),
    // Creature texts: the shipped chunks carry only «text fingerprint → Italian» (and the ability names); the sources with `en` stay for translators and tests
    creatureTextsCompact(),
    // Fails the build if two output chunks import each other (production-only white page: TDZ «Cannot access 'x' before initialization»)
    chunkCycleGuard(),
    // Installable app (Android Chrome/Edge, iOS Safari "Add to Home Screen"). Off in dev so HMR is untouched.
    VitePWA({
      registerType: 'autoUpdate',
      // The app owns page reload, including waiting for control and flushing edits.
      injectRegister: false,
      includeAssets: ['vite.svg', 'apple-touch-icon.png'],
      manifest: pwaManifest,
      workbox: {
        // Keep activation compatible with deployed clients that cannot send
        // SKIP_WAITING. Activation never reloads a page: the app handles that.
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        // App shell and small lazy chunks (bootstrap is ~3 MB, hence the 6 MiB limit: Workbox silently skips bigger files).
        // Precache = what the app needs to START offline: shell + the game-data loader `pf2e-core-<hash>.js` (~0.9 MB, statically
        // imported by the routes). The heavy hashed chunks (game-data blob, IT translations) are NOT precached: they would be
        // ~37 MB downloaded at install; they go through the runtime routes below (CacheFirst, filled on first use).
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        // + the 3D dice theme (`public/assets/dice-box`: physics wasm, theme json, specular jpg; ~490 KiB, the png of the theme are
        // already matched above) and the dice library chunk `dice-vendor-*.js` (~2.6 MiB, matched by the js glob): without them the dice
        // stay blank at the first offline start after the first visit (B604).
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}', 'assets/dice-box/**/*.{json,jpg,wasm}'],
        // Creature archive (src/data/creatureIndex.ts): ~154 shards (~90 MB) + index, fetched on demand, never precached.
        // `pf2e-core-data-*` is the 24 MB blob only: the loader `pf2e-core-<hash>.js` must stay in the precache. `*.it-*.js` = IT tables.
        globIgnores: ['**/pf2e-core-data-*.js', '**/*.it-*.js', '**/shard-*.js', '**/creature-index.generated-*.js'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          // Immutable (hashed) heavy chunks: the URL changes with the content, so CacheFirst is always right. No maxAgeSeconds:
          // Workbox measures age from the response date, so an expiry would break offline use after that time; the cache is
          // bounded by entry count (old versions are evicted, least recently used first) and dropped on quota errors.
          // cacheWillUpdate: a missing chunk is answered by the SPA rewrite of firebase.json with index.html (200, text/html): never
          // store it under a chunk URL (CacheFirst would then serve HTML as JavaScript forever). Only JavaScript responses are saved.
          { urlPattern: /\/assets\/js\/pf2e-core-data-[^/]+\.js$/, handler: 'CacheFirst', options: { cacheName: 'pf2e-game-data', expiration: { maxEntries: 1, purgeOnQuotaError: true }, plugins: [onlyJavaScriptResponses] } },
          { urlPattern: /\/assets\/js\/[^/]+\.it-[^/]+\.js$/, handler: 'CacheFirst', options: { cacheName: 'pf2e-it-translations', expiration: { maxEntries: IT_TRANSLATIONS_MAX_ENTRIES, purgeOnQuotaError: true }, plugins: [onlyJavaScriptResponses] } },
          { urlPattern: /^https:\/\/fonts\.gstatic\.com\//, handler: 'CacheFirst', options: { cacheName: 'google-fonts-files', expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 } } },
          { urlPattern: /^https:\/\/fonts\.googleapis\.com\//, handler: 'StaleWhileRevalidate', options: { cacheName: 'google-fonts-css' } },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  // Production only: strip console.log/info/debug and debugger (console.warn/error stay)
  esbuild: command === 'build'
    ? { pure: ['console.log', 'console.info', 'console.debug'], drop: ['debugger'] }
    : undefined,
  server: {
    port: 5173,
    host: true,
    // Skip speculative transforms of the ~15k eager-glob JSON imports (they exhaust file handles on Windows)
    preTransformRequests: false,
    watch: {
      // Reduce the number of files watched simultaneously
      usePolling: false,
      // Increase debounce to reduce file system calls
      interval: 1000,
      // Ignore bestiary and other unused data files
      // Also ignore static JSON files to prevent "too many open files" error on Windows
      ignored: [
        '**/node_modules/**',
        '**/dist/**',
        '**/reference/**',
        // Other worktrees (.claude/worktrees) and audit output hold thousands of files the app never imports
        '**/.claude/**',
        '**/audit-out/**',
        '**/src/data/pf2e/*bestiary*/**',
        '**/src/data/pf2e/paizo-pregens/**',
        '**/src/data/pf2e/iconics/**',
        // Ignore all static JSON data files (they don't change during dev)
        '**/src/data/pf2e/**/*.json',
      ]
    }
  },
  optimizeDeps: {
    // Keep the original module boundaries for diceBoxLifecycle in dev.
    exclude: ['@3d-dice/dice-box'],
    // Force pre-bundling of these dependencies
    include: ['react', 'react-dom', 'react-router-dom'],
  },
  build: {
    // Improve build performance
    chunkSizeWarningLimit: 1500,
    // Enable source maps for production debugging (smaller than inline)
    sourcemap: false,
    // esbuild minification (much faster than terser on ~35 MB of JS)
    minify: 'esbuild',
    rollupOptions: {
      onwarn(warning, warn) {
        // Ignore certain warnings
        if (warning.code === 'UNRESOLVED_IMPORT') {
          // Suppress UNRESOLVED_IMPORT warnings for @/ path aliases
          // as they are resolved correctly by Vite during dev
          return;
        }
        // Use default for all other warnings
        warn(warning);
      },
      output: {
        // Improve chunk splitting
        manualChunks: (id) => {
          // Creature texts (src/utils/creatureTextLoaders.ts): the names in one chunk, the texts and descriptions in a few groups of files, all
          // named `*.it` so the PWA rules keep them out of the precache and in the runtime cache `pf2e-it-translations` (maxEntries above,
          // IT_TRANSLATIONS_MAX_ENTRIES, must stay above the number of `.it` chunks, planned files included: guard in creatureChunks.test.ts). Must come BEFORE the bestiary rule below: the folder `creatures-bestiary-texts` has that word.
          const creatureChunk = creatureChunkName(id);
          if (creatureChunk) return creatureChunk;
          // Skip bestiary files entirely (not used in app)
          if (id.includes('bestiary') || id.includes('paizo-pregens') || id.includes('iconics')) {
            return undefined;
          }

          // React core libraries
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'react-vendor';
          }
          // React Router
          if (id.includes('node_modules/react-router')) {
            return 'react-vendor';
          }

          // Split PF2E data by type for better caching and lazy loading
          if (id.includes('/pf2e/spells/')) {
            return 'pf2e-spells';
          }
          if (id.includes('/pf2e/feats/')) {
            return 'pf2e-feats';
          }
          if (id.includes('/pf2e/equipment/')) {
            return 'pf2e-equipment';
          }
          if (id.includes('/pf2e/actions/')) {
            return 'pf2e-actions';
          }
          if (id.includes('/pf2e/ancestries/') || id.includes('/pf2e/heritages/')) {
            return 'pf2e-ancestries';
          }
          if (id.includes('/pf2e/classes/') || id.includes('/pf2e/class-features/')) {
            return 'pf2e-classes';
          }

          // The game-data blob (~24 MB) in a chunk of its own, reached only by the dynamic import in data/gameDataLoader.ts.
          // The `pf2e-core-data` name keeps it out of the PWA precache (globIgnores '**/pf2e-core-data-*.js' above) and
          // routes it to the runtime CacheFirst cache 'pf2e-game-data' (regex on /assets/js/pf2e-core-data-). At ~24 MB it is
          // also OVER maximumFileSizeToCacheInBytes (6 MiB). The loader chunk 'pf2e-core' (below) IS precached.
          if (id.includes('pf2e-data.generated')) {
            return 'pf2e-core-data';
          }

          // PF2e loader and utilities
          if (id.includes('pf2e-loader')) {
            return 'pf2e-core';
          }

          // Class progression tables: a LEAF module (data/classProgressions.ts has no runtime imports) in a chunk of its own.
          // `class-data` below imports the loader (classSpecializations -> pf2e-loader), so it imports `pf2e-core`; the moment a
          // module that lives in `pf2e-core` reads the progressions (featSlotUsage -> getFeatLevels, 2026-12-08) and the table sat in
          // `class-data`, the two chunks imported each other: production build white page, «Cannot access 'j' before initialization»
          // at class-data's module-level code. A leaf chunk cannot close a cycle. The build fails if one appears (vite-plugins/chunk-cycles.ts).
          // Keep it free of runtime imports (type-only imports are fine).
          if (/\/classProgressions\.ts(\?.*)?$/.test(id)) {
            return 'class-progressions';
          }

          // Class features and progressions
          if (id.includes('classFeatures') || id.includes('classProgressions') || id.includes('classSpecializations') || id.includes('classResourceTemplates')) {
            return 'class-data';
          }

          // Translations
          if (id.includes('translations')) {
            return 'translations';
          }

          // Vite's dynamic-import preload helper: keep it out of dice-vendor (dice-box uses dynamic
          // imports too), otherwise every chunk imports dice-vendor and the lazy load is lost
          if (id.includes('vite/preload-helper')) {
            return 'react-vendor';
          }

          // 3D dice library (loaded lazily on the first roll)
          if (id.includes('node_modules/@3d-dice')) {
            return 'dice-vendor';
          }

          // QR generator: its own chunk, loaded only when the share QR opens (otherwise it would join the initial vendor chunk)
          if (id.includes('node_modules/qrcode-generator')) {
            return 'qrcode-vendor';
          }

          // Firebase SDK (auth + firestore, ~600 KB): its own chunk, loaded on demand (login, sync, GM session, share link; src/contexts/AuthContext.tsx,
          // src/services/sessionLazy.ts). In the generic `vendor` chunk it would stay in the startup closure. Precached like the other chunks (offline).
          if (id.includes('node_modules/firebase/') || id.includes('node_modules/@firebase/')) {
            return 'firebase-vendor';
          }

          // 3D rendering libraries
          if (id.includes('three') || id.includes('webgl') || id.includes('world')) {
            return 'rendering-vendor';
          }

          // Other node_modules - group by package
          if (id.includes('node_modules')) {
            // Extract package name
            const match = id.match(/node_modules\/(@[^/]+\/[^/]+|[^/]+)/);
            if (match) {
              const packageName = match[1].replace('@', '');
              // Group small packages together
              if (packageName.startsWith('react')) {
                return 'react-vendor';
              }
              return 'vendor';
            }
          }
        },
        // Improve asset file naming for caching
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name?.split('.') || [];
          const ext = info[info.length - 1];
          if (/png|jpe?g|svg|gif|tiff|bmp|ico/i.test(ext)) {
            return `assets/images/[name]-[hash][extname]`;
          }
          if (/woff|woff2|eot|ttf|otf/i.test(ext)) {
            return `assets/fonts/[name]-[hash][extname]`;
          }
          return `assets/[name]-[hash][extname]`;
        },
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
      },
    },
  },
}))
