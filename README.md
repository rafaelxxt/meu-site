# RS DIGITAL — site institucional

Landing page da RS DIGITAL (Rafael Santos), estúdio de criação de sites, experiências 3D, animações,
menus digitais e landing pages. Vite sem framework, Three.js para o globo, Lenis suavizando só a roda do
mouse e um único `requestAnimationFrame`. Sem GSAP, sem trava de rolagem.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5183
npm run build    # gera dist/
npm run preview  # confere o build no servidor do Vite
npm run imagens  # regenera os WebP a partir de fonte/fotos/ (precisa do Sharp)
```

Node 20+ (o projeto foi feito no Node 24). O `base` do Vite vem de `VITE_BASE` e o padrão é `/`
(Vercel). O workflow do GitHub Pages define `VITE_BASE=/meu-site/` porque publica numa subpasta:
lá o endereço é http://localhost:5183/meu-site/ no dev simulado. No dia a dia, `npm run dev` abre em
http://localhost:5183/.

## O que preencher antes de publicar

Todos os dados da marca ficam em **`src/config.js`** e nos marcadores `[preencher]` espalhados pelo HTML.
Enquanto um dado falta, o site não quebra: os botões de WhatsApp levam ao formulário de contato, o botão
flutuante some, e os canais sem dado continuam marcados.

| dado | onde |
|---|---|
| WhatsApp (só números, DDI+DDD, ex. `5511999999999`) | `src/config.js` → `whatsapp` |
| E-mail | `src/config.js` → `email` |
| Instagram (URL completa) | `src/config.js` → `instagram` |
| Domínio final | `src/config.js` → `dominio`, `public/robots.txt`, `public/sitemap.xml`, `og:url`/`og:image` no `index.html` |
| Números, textos provisórios e o que mais aparecer como `[preencher]` | busque por `[preencher]` no projeto |

Busca rápida:

```bash
grep -rn "\[preencher" src public index.html rodape* 2>/dev/null
```

## O que é fictício hoje

- **O formulário de contato** valida no navegador e abre o WhatsApp com a mensagem escrita. Ele não guarda
  nada: não há banco para esse formulário, nem armazenamento de conversas.
- **Avaliações** são reais a partir do backend (Vercel + Neon): o visitante envia, a avaliação fica
  `pendente` e só aparece no site depois que o admin aprova em `/admin.html`. Sem `DATABASE_URL`, a
  lista mostra um aviso e o envio responde "indisponível" — a página não quebra.
- **Botões de orçamento** ("Falar no WhatsApp", "Pedir orçamento", "Começar um projeto", "Quero algo assim")
  usam o mesmo número central. Ligue cada um ao destino real quando houver (checkout, WhatsApp, formulário).
- **Portfólio**: as quatro peças (Aurora, Casa Vértice, Mercado Bento, Pulso) são demonstrações
  conceituais, marcadas como "Demonstração" — não são projetos entregues a clientes.
- **Imagens** de Experiências e Sobre são geradas para a demo; troque pelas reais em `fonte/fotos/` e rode
  `npm run imagens`.

## Estrutura

- `index.html` — `<head>`/SEO, camadas fixas (canvas do globo, pontos, barra, filtro SVG) e a ordem das
  seções (`<!-- @secao nome -->`).
- `src/sections/` — uma seção por arquivo (HTML + CSS), montadas pelo plugin `secoes` do `vite.config.js`.
- `src/motion/` — rolagem (Lenis + rAF), globo (Three.js), coreografia, arrasto, reveal, números,
  WhatsApp, formulários, avaliações, nav, barra, toque.
- `src/styles/` — `site.css` (importa tudo), `tokens.css` (paleta e tipografia), `base.css`, `legal.css`.
- `api/` — funções serverless: `avaliacoes.js` (público) e `admin/` (login, logout, moderação), com
  `_lib/` (http, banco, sessão, validação). Rodam no middleware do `vite.config.js` no dev e na Vercel.
- `admin.html` + `src/admin/` — painel de moderação (página separada, `noindex`).
- `db/schema.sql` — tabelas `avaliacoes` e `tentativas_login`; `scripts/senha.mjs` — gera o hash e o segredo.
- `public/` — texturas do globo, imagens WebP, OG, favicon, `robots.txt`, `sitemap.xml`, headers de deploy.

## Segurança

- HTTPS obrigatório em produção (os headers abaixo já vêm com HSTS).
- Headers prontos para **Netlify** (`public/_headers`), **Vercel** (`vercel.json`) e **Apache**
  (`public/.htaccess`): CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`,
  anti-framing (`X-Frame-Options: DENY` + `frame-ancestors 'none'`) e CSP.
  A CSP permite `'unsafe-inline'` só em estilos (o `<style>` da primeira pintura e os `style` inline das
  seções). Nenhum script inline é usado.
- Nenhuma chave, token ou senha no frontend. A senha do admin existe só como hash (env `ADMIN_SENHA_HASH`);
  o `SESSION_SECRET` assina o cookie e tempera os hashes de IP.
- **Avaliações** (API em `api/`):
  - validação no servidor (`api/_lib/avaliacao.js`): nome 2–60, nota inteira 1–5, comentário 10–600, sem
    caracteres de controle; nada do visitante é renderizado como HTML (o front usa `textContent`);
  - limite de 4 envios por hora por IP (guarda só o hash do IP com sal do servidor);
  - isca invisível (`name="site"`) e tempo mínimo de preenchimento (2,5 s): envio suspeito vira
    `rejeitada` em vez de `pendente`;
  - consultas parametrizadas (`@neondatabase/serverless`), sem concatenar SQL.
- **Admin** (`/admin.html`): senha única conferida com `scrypt` (`timingSafeEqual`), cookie de sessão
  `HttpOnly`, `Secure`, `SameSite=Strict` assinado com HMAC (4 h), login limitado a 8 tentativas/15 min por
  IP, todas as ações conferem `Origin` e o cabeçalho `x-rs-admin` (CSRF). A página é `noindex`.
- O site não declara conformidade automática com a LGPD nem promete invulnerabilidade; a política de
  privacidade descreve o que acontece de fato (o formulário de contato abre o WhatsApp da Meta; as
  avaliações ficam guardadas no banco até a moderação).

## Avaliações e admin (Vercel + Neon)

1. **Banco**: crie um projeto no [Neon](https://neon.tech). O caminho recomendado é a CLI:

   ```bash
   npm i -g neon@latest
   neon init -y --org-id <org> --project-id <projeto> --branch production --services postgres,auth
   neon login      # abre o navegador e espera a autorização
   neon deploy     # grava as variáveis no .env.local
   ```

   `neon deploy` escreve `DATABASE_URL` (pooler, para a aplicação), `DATABASE_URL_UNPOOLED` (direta,
   para migração) e as variáveis do Neon Auth. Também dá para colar a connection string à mão em
   `.env.local` (modelo em `.env.local.example`). Depois, rode:

   ```bash
   npm run banco
   ```

   Ele aplica `db/schema.sql` (tabelas `avaliacoes` e `tentativas_login`), preferindo
   `DATABASE_URL_UNPOOLED`. Também funciona colar o SQL no editor do Neon.
2. **Variáveis de ambiente** na Vercel (Project → Settings → Environment Variables):

   | variável | o que é |
   |---|---|
   | `DATABASE_URL` | connection string do Neon (use a com `sslmode=require`) |
   | `ADMIN_SENHA_HASH` | hash da senha do admin, gerado abaixo |
   | `SESSION_SECRET` | segredo aleatório que assina o cookie, gerado abaixo |

   Gere os dois com:

   ```bash
   node scripts/senha.mjs "sua-senha-com-10-ou-mais"
   ```

   Copie as duas linhas que ele imprime. Para o dev local, ponha as mesmas variáveis em `.env.local`
   (modelo em `.env.local.example`, já ignorado pelo git).
3. **Publicar**: importe o repositório na Vercel. O Vite gera `dist/` e as funções em `api/` viram
   Serverless Functions automaticamente; o `vercel.json` traz os headers.
   O site fica na raiz (`/`) e o admin em `/admin.html`.
4. **Moderar**: entre em `/admin.html` com a senha. A lista mostra pendentes primeiro; cada item tem
   **Aprovar**, **Rejeitar** e **Excluir**. O site público só recebe as aprovadas.

O workflow do GitHub Pages continua funcionando como publicação legada (`/meu-site/`), mas sem API: lá a
lista de avaliações mostra o aviso de indisponível. O destino principal agora é a Vercel.

## Deploy

**Principal: Vercel** (site + API + admin). Importe o repositório, configure as variáveis de ambiente da
seção "Avaliações e admin" e publique. O `base` é `/`. Front em `dist/`, funções em `api/`.

**Legado: GitHub Pages** pelo workflow `.github/workflows/deploy.yml`: a cada push na `main`, o Actions roda
`npm ci`, `npm run build` (com `VITE_BASE=/meu-site/`) e publica o `dist/` em
https://rafaelxxt.github.io/meu-site/. Sem backend nesse destino.

1. No repositório, em **Settings → Pages**, escolha **Source: GitHub Actions** (uma vez só).
2. Faça o push na `main` — ou dispare o workflow pela aba **Actions** (`workflow_dispatch`).
3. Para publicar em outro endereço, ajuste `VITE_BASE` e as URLs absolutas
   (`src/config.js` → `dominio`, `public/robots.txt`, `public/sitemap.xml`, `og:url`/`og:image` no
   `index.html`).

## Conferido nesta entrega

- `npm run build` passou; `dist/` servido por servidor estático: `/`, `/admin.html`, `/termos.html` e
  `/privacidade.html` sem 404 e sem erro de console (tirando `/api/`, que só existe na Vercel).
- API (57 verificações): validação de nome/nota/comentário, hash scrypt e sessão HMAC (adulteração,
  expiração, ausência de segredo), hash de IP, origem/CSRF, corpo JSON (415/413/400), rotas 405 e,
  sem banco, 503 nas rotas públicas e 503/401 nas protegidas.
- Interface (42 verificações, API simulada): lista aprovada renderizada como texto (payload com HTML não
  executa), estrelas certas, estado vazio, formulário (vazio, 201, 422, 429, 503), admin (login errado,
  login certo, contagem, aprovar com `x-rs-admin`, sair) e FAQ abrindo.
- 1456×840, 768×1024 e 390×844 sem rolagem lateral; rodapé aponta para `#avaliacoes`, `#planos` e `#faq`.
- **Neon real (05/12/2026)**: schema aplicado na branch `production`; `GET /api/avaliacoes` devolveu 200,
  `POST` devolveu 201 e criou a linha como `pendente`, e a linha de teste foi apagada em seguida.
  Falta conferir na Vercel (variáveis de ambiente + deploy) e a aprovação pelo `/admin.html` em produção.
