import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        name: 'psych-guide 精神医学量表自测',
        short_name: 'psych-guide',
        lang: 'zh-CN',
        display: 'standalone',
        theme_color: '#3a5876',
        background_color: '#f5f5f4',
        icons: [
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2,png}'],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        // Split rarely-changing third-party core into dedicated vendor chunks: repeat visits
        // hit cache, and chunks can be downloaded in parallel with app code.
        // pinyin-pro / modern-screenshot are dynamic imports — keep their on-demand chunks as-is.
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return;
          if (
            /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(
              id,
            )
          )
            return 'vendor-react';
          if (id.includes('i18next')) return 'vendor-i18n';
          if (id.includes('dexie')) return 'vendor-db';
        },
      },
    },
  },
  test: {
    environment: 'happy-dom',
    globals: false,
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    coverage: { provider: 'v8' },
    alias: {
      'virtual:pwa-register/react': new URL('./src/test/__mocks__/pwa-register.ts', import.meta.url)
        .pathname,
    },
  },
});
