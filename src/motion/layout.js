// Medidas da página: ajusta as palavras gigantes à largura da tela e posiciona o hero
// (palavra, texto e globo) com as proporções do conceito. Roda no load, nas fontes e no resize.
import { tela } from './rolagem.js';

const docTop = el => el.getBoundingClientRect().top + window.scrollY;

// mede a palavra a 100 px: largura, linha de base e topo das letras altas
function medir(el) {
  const antes = el.style.fontSize;
  el.style.fontSize = '100px';
  const caixa = el.getBoundingClientRect();
  // a largura é a do texto (o elemento pode ser um bloco na largura toda)
  const faixaTexto = document.createRange();
  faixaTexto.selectNodeContents(el);
  const larguraTexto = faixaTexto.getBoundingClientRect().width;
  const sonda = document.createElement('span');
  sonda.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
  el.appendChild(sonda);
  const base = sonda.getBoundingClientRect().top - caixa.top;
  sonda.remove();
  const cs = getComputedStyle(el);
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = `${cs.fontWeight} 100px ${cs.fontFamily}`;
  const m = ctx.measureText(el.textContent.trim());
  el.style.fontSize = antes;
  return { w: larguraTexto, base, alto: m.actualBoundingBoxAscent || 74 };
}

export const L = {};

export function ajustarPalavras() {
  // palavras gigantes de ponta a ponta (hero "MUNDO", rodapé "DIGITAL")
  document.querySelectorAll('[data-palavra]').forEach(el => {
    const m = medir(el);
    const borda = Math.max(6, tela.w * 0.007);
    let f = ((tela.w - borda * 2) / m.w) * 100;
    if (el.classList.contains('hero__palavra') && !tela.celular) {
      // em tela muito larga a palavra não passa de 36% da altura
      f = Math.min(f, (tela.h * 0.36) / (m.alto / 100));
    }
    el.style.fontSize = `${f.toFixed(2)}px`;
    el._medida = { f, base: (m.base * f) / 100, alto: (m.alto * f) / 100, w: (m.w * f) / 100 };
  });
}

export function medirHero() {
  const hero = document.querySelector('.hero');
  const palavra = hero?.querySelector('.hero__palavra');
  if (!palavra) { L.hero = null; return; }
  const m = palavra._medida;
  const W = tela.w;
  const H = hero.getBoundingClientRect().height;
  const navH = tela.celular ? 64 : 96;
  let topoLetras;
  let d;
  let globoTopo;
  if (tela.celular) {
    const nota = hero.querySelector('.hero__nota');
    const lead = hero.querySelector('.hero__lead');
    const leadFim = lead.offsetTop + lead.offsetHeight;
    hero.style.setProperty('--nota-topo', `${Math.round(leadFim + 18)}px`);
    const notaFim = leadFim + 18 + nota.offsetHeight;
    topoLetras = Math.max(notaFim + 40, H * 0.355);
    // no celular o globo passa da largura da tela; no tablet em pé ele cabe na altura
    d = W <= 760 ? W * 1.5 : Math.min(W * 1.05, H * 0.9);
    globoTopo = topoLetras + m.alto * 0.7;
  } else {
    topoLetras = Math.max(navH + 16, H * 0.137);
    d = Math.min(W * 0.515, H * 0.88);
    globoTopo = topoLetras + m.alto * 0.71;
  }
  const palavraTopo = topoLetras - (m.base - m.alto);
  const base = topoLetras + m.alto;
  hero.style.setProperty('--palavra-tam', `${m.f.toFixed(2)}px`);
  hero.style.setProperty('--palavra-topo', `${palavraTopo.toFixed(1)}px`);
  hero.style.setProperty('--base', `${base.toFixed(1)}px`);
  hero.style.setProperty('--globo-topo', `${globoTopo.toFixed(1)}px`);
  hero.style.setProperty('--globo-d', `${d.toFixed(1)}px`);
  L.hero = { altura: H, topoLetras, base, globoTopo, d };
}

export function medirSecoes() {
  // o globo dos serviços: cabe entre as colunas de texto dos lados
  const margem = Math.min(72, Math.max(20, tela.w * 0.039));
  L.r1 = tela.celular ? tela.w * 0.5 : Math.min(tela.h * 0.37, (tela.w - 2 * margem) * 0.225);
  document.documentElement.style.setProperty('--globo-servicos', `${(L.r1 * 2).toFixed(1)}px`);
  // cada medida só existe se a seção existe (tirar uma seção do index.html deixa a dela em null)
  const serv = document.querySelector('.servicos');
  const blocos = serv ? [...serv.querySelectorAll('.servicos__bloco')] : [];
  L.servicos = serv && blocos.length ? {
    topo: docTop(serv),
    altura: serv.offsetHeight,
    blocos: blocos.map(b => ({ topo: docTop(b), altura: b.offsetHeight })),
  } : null;
  const contato = document.querySelector('.contato');
  const aside = contato?.querySelector('.contato__direto');
  const corpoTopo = contato?.querySelector('.contato__topo .corpo');
  const fotoSobre = document.querySelector('.sobre__foto') || document.querySelector('.sobre');
  if (contato && aside && corpoTopo) {
    const caixa = aside.getBoundingClientRect();
    L.contato = {
      topo: docTop(contato),
      altura: contato.offsetHeight,
      corpoDireita: corpoTopo.getBoundingClientRect().right,
      // acima de onde o globo pode aparecer no contato: o fim da foto do sobre
      fotoFim: fotoSobre ? fotoSobre.getBoundingClientRect().bottom + window.scrollY : docTop(contato),
      aside: { x: caixa.left, w: caixa.width, top: caixa.top + window.scrollY, bottom: caixa.bottom + window.scrollY },
    };
  } else L.contato = null;
  const fecho = document.querySelector('.fecho');
  const marcaFecho = fecho?.querySelector('.fecho__marca');
  const linhaFecho = fecho?.querySelector('.fecho__linha');
  if (fecho && marcaFecho && linhaFecho) {
    // a tinta de "NO AR." (não a caixa do bloco): o globo fica à direita dela
    const tinta = document.createRange();
    tinta.selectNodeContents(marcaFecho);
    L.fecho = {
      topo: docTop(fecho),
      marcaDireita: tinta.getBoundingClientRect().right,
      linhaTopo: docTop(linhaFecho),
      linhaDireita: linhaFecho.getBoundingClientRect().right,
    };
  } else L.fecho = null;
  const rodape = document.querySelector('.rodape');
  L.rodape = rodape ? { topo: docTop(rodape), altura: rodape.offsetHeight } : null;
  L.doc = document.documentElement.scrollHeight;
}

export function medirTudo() {
  tela.w = document.documentElement.clientWidth || window.innerWidth;
  tela.h = window.innerHeight;
  // abaixo de 1100 a composição empilhada (texto primeiro, globo depois); acima, o globo ao lado do texto
  tela.celular = tela.w <= 1100;
  ajustarPalavras();
  medirHero();
  medirSecoes();
  L.w = tela.w;
  L.h = tela.h;
  L.celular = tela.celular;
}
