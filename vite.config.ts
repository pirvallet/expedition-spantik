import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// L'adresse de publication (GitHub Pages) : https://<compte>.github.io/expedition-spantik/
// Elle ne doit jamais changer, sinon les données du téléphone deviendraient inaccessibles.
const BASE = process.env.BASE_PATH ?? '/expedition-spantik/';

export default defineConfig({
  base: BASE,
  define: {
    __VERSION__: JSON.stringify(process.env.npm_package_version ?? 'dev'),
    __DATE_BUILD__: JSON.stringify(new Date().toISOString().slice(0, 16).replace('T', ' ')),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icone.svg', 'exercices/*.jpg'],
      manifest: {
        name: 'Expédition Spantik',
        short_name: 'Spantik',
        description: 'Dix-huit mois de préparation, du marathon au sommet du Spantik',
        lang: 'fr',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        background_color: '#eaf1f5',
        theme_color: '#18354d',
        icons: [
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
  },
});
