import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Uma seção por arquivo: <!-- @secao hero --> no index.html vira o conteúdo de src/sections/hero.html
// (vale dentro das próprias seções).
const MARCA = /<!--\s*@secao\s+([\w-]+)\s*-->/g;
const inclui = (html) =>
  html.replace(MARCA, (_, nome) => inclui(readFileSync(resolve(import.meta.dirname, `src/sections/${nome}.html`), 'utf8')));
const secoes = () => ({
  name: 'secoes',
  transformIndexHtml: { order: 'pre', handler: inclui },
  handleHotUpdate({ file, server }) {
    if (file.includes('/src/sections/') && file.endsWith('.html')) server.ws.send({ type: 'full-reload' });
  },
});

const raiz = import.meta.dirname;

export default defineConfig({
  plugins: [secoes()],
  // GitHub Pages de projeto publica em subpasta: https://rafaelxxt.github.io/meu-site/
  // (o base também vale no dev/preview: http://localhost:5183/meu-site/)
  base: '/meu-site/',
  server: { port: 5183, strictPort: true },
  preview: { port: 5183, strictPort: true },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    // o Three.js vem num pedaço próprio, carregado depois da página (import dinâmico em main.js)
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      input: {
        principal: resolve(raiz, 'index.html'),
        privacidade: resolve(raiz, 'privacidade.html'),
        termos: resolve(raiz, 'termos.html'),
      },
    },
  },
});
