import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: [
        'icons/favicon.svg',
        'icons/pwa-192.png',
        'icons/pwa-512.png',
        'icons/pwa-maskable-512.png',
      ],
      manifest: {
        name: 'MyDync',
        short_name: 'MyDync',
        description:
          'Personal, private-by-default daily life tracker for habits, tasks, focus, finance, wellness, and journaling.',
        display: 'standalone',
        start_url: '/',
        theme_color: '#4F46E5',
        background_color: '#09090B',
        icons: [
          { src: '/icons/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/pwa-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/icons/pwa-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          { name: 'Log Water', short_name: 'Water', url: '/wellness', icons: [{ src: '/icons/pwa-192.png', sizes: '192x192' }] },
          { name: 'Add Task', short_name: 'Tasks', url: '/tasks', icons: [{ src: '/icons/pwa-192.png', sizes: '192x192' }] },
          { name: 'Focus Timer', short_name: 'Focus', url: '/tasks?tab=focus', icons: [{ src: '/icons/pwa-192.png', sizes: '192x192' }] },
          { name: "Today's Diary", short_name: 'Diary', url: '/diary', icons: [{ src: '/icons/pwa-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        importScripts: ['/sw-push.js'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/auth\//, /^\/api\//],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-charts', test: /node_modules[\\/]recharts/ },
            { name: 'vendor-editor', test: /node_modules[\\/]@tiptap/ },
            { name: 'vendor-motion', test: /node_modules[\\/]framer-motion/ },
            { name: 'vendor-supabase', test: /node_modules[\\/]@supabase/ },
            { name: 'vendor-db', test: /node_modules[\\/]dexie/ },
            { name: 'vendor-icons', test: /node_modules[\\/]lucide-react/ },
            { name: 'vendor-dates', test: /node_modules[\\/]date-fns/ },
            { name: 'theme-characters', test: /src[\\/]features[\\/]themes[\\/]ThemeCharacter/ },
          ],
        },
      },
    },
  },
});
