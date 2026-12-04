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

Node 20+ (o projeto foi feito no Node 24). O `base` do Vite é `/meu-site/` (GitHub Pages de projeto):
no `npm run dev` e no `npm run preview`, abra http://localhost:5183/meu-site/.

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

- **O formulário** valida no navegador e abre o WhatsApp com a mensagem escrita. O site não guarda nada:
  não há backend, banco de dados nem armazenamento de conversas.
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
  WhatsApp, formulário, nav, barra, toque.
- `src/styles/` — `site.css` (importa tudo), `tokens.css` (paleta e tipografia), `base.css`, `legal.css`.
- `public/` — texturas do globo, imagens WebP, OG, favicon, `robots.txt`, `sitemap.xml`, headers de deploy.

## Segurança

- HTTPS obrigatório em produção (os headers abaixo já vêm com HSTS).
- Headers prontos para **Netlify** (`public/_headers`), **Vercel** (`vercel.json`) e **Apache**
  (`public/.htaccess`): CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`,
  anti-framing (`X-Frame-Options: DENY` + `frame-ancestors 'none'`) e CSP.
  A CSP permite `'unsafe-inline'` só em estilos (o `<style>` da primeira pintura e os `style` inline das
  seções). Nenhum script inline é usado.
- Nenhuma chave, token ou senha no frontend. Nenhum dado de visitante é armazenado.
- O formulário valida no cliente (limites de tamanho nos campos). Se você criar um backend, valide tudo
  de novo no servidor e nunca renderize conteúdo do visitante como HTML.
- O site não declara conformidade automática com a LGPD nem promete invulnerabilidade; a política de
  privacidade descreve o que acontece de fato (o formulário abre o WhatsApp da Meta; o site não guarda).

## Deploy

Publicação automática no GitHub Pages pelo workflow `.github/workflows/deploy.yml`: a cada push na
`main`, o Actions roda `npm ci`, `npm run build` e publica o `dist/` em
https://rafaelxxt.github.io/meu-site/.

1. No repositório, em **Settings → Pages**, escolha **Source: GitHub Actions** (uma vez só).
2. Faça o push na `main` — ou dispare o workflow pela aba **Actions** (`workflow_dispatch`).
3. Para publicar em outro endereço, ajuste o `base` no `vite.config.js` e as URLs absolutas
   (`src/config.js` → `dominio`, `public/robots.txt`, `public/sitemap.xml`, `og:url`/`og:image` no
   `index.html`).

## Conferido nesta entrega

- `npm run build` passou.
- Console sem erros e sem 404 no dev e no build servido por servidor estático.
- 1456×840, 1366×768, 1200×800, 1024×768, 900×700, 390×844 e 375×553 sem rolagem lateral.
- Formulário: vazio mostra os três erros e foca o primeiro campo; preenchido abre o WhatsApp (ou mostra o
  marcador enquanto o número não existe).
- Menu do celular abre e fecha; `prefers-reduced-motion` desliga suavização, desfoques e parallax.
