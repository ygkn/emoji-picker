import { readFile } from 'node:fs/promises';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig, type Plugin } from 'vitest/config';

const base = '/emoji-picker/';

/**
 * emoji-datasource ships ~1.5 MB of JSON, mostly sprite-sheet coordinates and
 * skin-tone variations the app does not use. Keep only the fields declared in
 * src/emoji-json.d.ts so the bundle (and the PWA precache) stays small.
 */
const slimEmojiData = (): Plugin => {
  const fields = [
    'name',
    'unified',
    'non_qualified',
    'short_name',
    'short_names',
    'text',
    'texts',
    'category',
    'subcategory',
    'sort_order',
  ];
  return {
    name: 'slim-emoji-data',
    enforce: 'pre',
    async load(id) {
      if (!id.endsWith('/emoji-datasource/emoji.json')) {
        return null;
      }
      const emoji: Record<string, unknown>[] = JSON.parse(
        await readFile(id, 'utf8'),
      );
      return JSON.stringify(
        emoji.map((item) =>
          Object.fromEntries(fields.map((field) => [field, item[field]])),
        ),
      );
    },
  };
};

export default defineConfig({
  base,
  plugins: [
    slimEmojiData(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'Emoji Picker',
        short_name: 'Emoji Picker',
        description: 'Pick and copy emoji as text or image.',
        start_url: base,
        scope: base,
        theme_color: '#ffffff',
        background_color: '#ffffff',
        display: 'standalone',
        icons: [
          {
            src: 'icons/192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icons/512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'icons/192-maskable.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icons/512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  define: {
    'import.meta.vitest': 'undefined',
  },
  test: {
    includeSource: ['src/**/*.{ts,tsx}'],
  },
});
