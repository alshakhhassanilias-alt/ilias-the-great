import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { packWorld } from './src/sim/worldpack';

/** the map goes into the game in its short form (4.4 MB of numbers become 1.5) */
const shortMap: Plugin = {
  name: 'short-map', enforce: 'pre',
  load(id) {
    if (!id.endsWith('/generated/world.json')) return null;
    const text = JSON.stringify(packWorld(JSON.parse(readFileSync(id, 'utf8'))));
    return { code: `export default JSON.parse(${JSON.stringify(text)})`, moduleType: 'js' } as never;
  },
};

export default defineConfig({
  plugins: [shortMap, react()],
  base: './',
  // everything (fonts, terrain texture) is inlined so the single-file build works offline
  build: { target: 'es2020', chunkSizeWarningLimit: 4000, assetsInlineLimit: 8_000_000 },
});
