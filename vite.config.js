import { defineConfig, loadEnv } from 'vite';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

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

// No lugar da Vercel, o dev local serve as mesmas funções de api/*.js (sem banco, elas respondem 503).
const apiLocal = () => ({
  name: 'api-local',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (!req.url?.startsWith('/api/')) return next();
      const caminho = req.url.split('?')[0].replace(/\/$/, '');
      const arquivo = resolve(raiz, `.${caminho}.js`);
      if (!arquivo.startsWith(resolve(raiz, 'api')) || !existsSync(arquivo)) return next();
      import(pathToFileURL(arquivo).href + `?t=${Date.now()}`)
        .then(({ default: handler }) => handler(req, res))
        .catch((erro) => {
          console.error('api-local:', erro);
          if (!res.headersSent) res.setHeader('Content-Type', 'application/json');
          res.statusCode = 500;
          res.end(JSON.stringify({ erro: 'Erro interno.' }));
        });
    });
  },
});

export default defineConfig(({ mode }) => {
  // as variáveis de .env.local valem para a API no dev (o cliente só vê as VITE_*)
  Object.assign(process.env, loadEnv(mode, raiz, ''));

  return {
    plugins: [secoes(), apiLocal()],
    // Vercel publica na raiz; o GitHub Pages de projeto publica em subpasta (deploy.yml passa VITE_BASE)
    base: process.env.VITE_BASE || '/',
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
          admin: resolve(raiz, 'admin.html'),
        },
      },
    },
  };
});
