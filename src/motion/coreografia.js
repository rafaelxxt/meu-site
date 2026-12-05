// Para onde o globo vai em cada ponto da rolagem. Só imagem segue a rolagem:
// posição, tamanho e giro do globo, e a luz dos pontos quando chegam de frente.
// A página nunca para: o globo é uma camada fixa que sobe mais devagar que o conteúdo.
import { L } from './layout.js';
import { REGIOES } from './globo.js';
import { tela, amortecer, limitar, suave, misturar, reduzido } from './rolagem.js';

// lat/lon de frente a cada serviço: o globo gira um trecho do planeta por bloco
const ORBITA = [
  { lat: -12, lon: -52 },
  { lat: 18, lon: -76 },
  { lat: 42, lon: -28 },
  { lat: 47, lon: 12 },
  { lat: 22, lon: 56 },
  { lat: 2, lon: 112 },
];

// quadros-chave: s = posição da rolagem (px); o resto é o estado do globo
function quadros() {
  const { w: W, h: H, celular } = tela;
  const hero = L.hero;
  const serv = L.servicos;
  const r0 = hero.d / 2;
  const cy0 = hero.globoTopo + r0;
  // no computador o globo entra um pouco à direita do centro, para a coluna de texto respirar
  const cx0 = celular ? W / 2 : W * 0.525;
  // sem a seção de serviços, o globo só sobe e sai pelo alto quando o hero acaba
  if (!serv) {
    return [
      { s: 0, cx: cx0, cy: cy0, r: r0, lat: -9, lon: -58 },
      { s: hero.altura * 0.9, cx: W / 2, cy: -r0 - 80, r: r0, lat: -4, lon: -20 },
    ];
  }
  const fim = serv.topo + serv.altura;
  const r1 = L.r1;
  const b0 = serv.blocos[0].topo;
  if (celular) {
    return [
      { s: 0, cx: W / 2, cy: cy0, r: r0, lat: -9, lon: -58 },
      { s: serv.topo - H * 0.15, cx: W / 2, cy: H * 0.33, r: r1, lat: -14, lon: -58 },
      { s: b0 - H * 0.55, cx: W / 2, cy: H * 0.33, r: r1, lat: 6, lon: -34 },
      { s: b0 - H * 0.12, cx: W / 2, cy: H * 0.33, r: r1, lat: 20, lon: -8 },
      { s: b0 + H * 0.55, cx: W / 2, cy: -r1 - 80, r: r1, lat: 28, lon: 30 },
      { s: fim, cx: W / 2, cy: -r1 - 80, r: r1, lat: 32, lon: 60 },
    ];
  }
  const qs = [
    { s: 0, cx: cx0, cy: cy0, r: r0, lat: -9, lon: -58 },
    { s: serv.topo - H * 0.04, cx: W / 2, cy: H * 0.5, r: r1, ...ORBITA[0] },
  ];
  serv.blocos.forEach((b, k) => {
    if (k > 0) qs.push({ s: b.topo - H * 0.38, cx: W / 2, cy: H * 0.5, r: r1, ...ORBITA[k % ORBITA.length] });
  });
  qs.push({ s: fim - H * 0.95, cx: W / 2, cy: H * 0.5, r: r1, lat: 10, lon: 150 });
  qs.push({ s: fim - H * 0.05, cx: W / 2, cy: -r1 - 100, r: r1 * 0.94, lat: 4, lon: 170 });
  segundoAto(qs, fim, W, H);
  return qs;
}

// Segundo ato (computador): depois dos serviços o globo se esconde no canto direito e
// volta duas vezes pelo canto — ao lado do título do contato e ao lado do "NO AR.".
// Os vãos são medidos em layout.js; o globo entra e sai na horizontal, nunca cruza texto,
// e o segundo vão termina antes da frase do fecho e do rodapé.
function segundoAto(qs, fim, W, H) {
  const c = L.contato;
  const f = L.fecho;
  const passo = H * 0.06;
  let ultimo = qs[qs.length - 1].s;
  const bloco = (s, cx, cy, r, lat, lon) => {
    s = Math.max(s, ultimo + 1);
    qs.push({ s, cx, cy, r, lat, lon });
    ultimo = s;
  };

  // contato: o vão à direita do texto do título, acima da coluna de canais
  let sb = null;
  if (c) {
    const direita = c.aside.x + c.aside.w;
    // a borda de cima é o início do contato: as seções que ficam entre o Sobre e ele
    // ocupam a largura toda, e o globo não pode passar por cima delas
    const rH = Math.min(H * 0.145, (direita - c.corpoDireita) / 2 - 12, (c.aside.top - c.topo) / 2 - H * 0.03);
    const cyH = H * 0.42;
    const sA = c.topo - cyH + rH;
    sb = c.aside.top - cyH - rH;
    if (rH > 40 && sb - sA > H * 0.1 && sA - H * 0.5 > fim) {
      const cxH = (c.corpoDireita + direita) / 2;
      const fora = W + rH + 120; // longe o bastante para o canvas parar de desenhar (visivel())
      bloco(sA - H * 0.5, W / 2, -rH - 100, rH, 8, -48);  // acima da tela, a caminho do canto
      bloco(sA - H * 0.28, fora, -rH - 100, rH, 8, -48);  // já fora, ainda acima
      bloco(sA - H * 0.14, fora, cyH, rH, 8, -48);        // desce fora da tela
      bloco(sA, fora, cyH, rH, 8, -48);
      bloco(sA + passo, cxH, cyH, rH, 8, -48);            // entra pelo canto, ao lado do título
      bloco(sb - passo, cxH, cyH, rH, 8, -48);
      bloco(sb, fora, cyH, rH, 8, -48);                   // sai antes do formulário chegar
    }
  }

  // fecho: o vão à direita de "NO AR.", entre a coluna de canais e a frase
  if (f) {
    const acima = c ? c.aside.bottom : f.topo;
    const rF = Math.min(H * 0.2, (f.linhaDireita - f.marcaDireita) / 2 - 20, (f.linhaTopo - acima) / 2 - H * 0.15);
    const cyF = H * 0.5;
    const sA = acima - cyF + rF;
    const sB = f.linhaTopo - cyF - rF;
    if (rF > 40 && sB - sA > H * 0.1 && sA - H * 0.16 > ultimo) {
      const cxF = (f.marcaDireita + f.linhaDireita) / 2;
      const fora = W + rF + 120;
      bloco(sA - H * 0.16, fora, cyF, rF, -12, -40);
      bloco(sA, fora, cyF, rF, -12, -40);
      bloco(sA + H * 0.08, cxF, cyF, rF, -12, -40);       // entra pelo canto, ao lado do "NO AR."
      bloco(sB - H * 0.08, cxF, cyF, rF, -12, -40);
      bloco(sB, fora, cyF, rF, -12, -40);
      bloco(sB + H * 0.4, fora, cyF, rF, -12, -40);       // fica fora até o fim da página
    }
  }
}

function interpolar(qs, s) {
  if (s <= qs[0].s) return { ...qs[0] };
  for (let i = 1; i < qs.length; i++) {
    if (s <= qs[i].s) {
      const a = qs[i - 1];
      const b = qs[i];
      const t = suave(limitar((s - a.s) / (b.s - a.s)));
      const o = {};
      for (const k of ['cx', 'cy', 'r', 'lat', 'lon']) o[k] = misturar(a[k], b[k], t);
      return o;
    }
  }
  return { ...qs[qs.length - 1] };
}

export function criarCoreografia(globo) {
  let qs = quadros();
  const atual = interpolar(qs, tela.y);
  const ponto = {};
  const aplicado = {};
  const giro = { lat: 0, lon: 0 }; // somado ao roteiro quando a mão gira o globo no hero
  // brilho de cada ponto: acende por tempo quando chega de frente (na entrada, de oeste para leste)
  const N = REGIOES.length;
  const aceso = new Array(N).fill(false);
  const ordemOeste = REGIOES.map((r, i) => ({ i, lon: r.lon })).sort((a, b) => a.lon - b.lon)
    .reduce((o, r, k) => { o[r.i] = k; return o; }, []);
  const alvoBrilho = new Float32Array(N);
  let inicio = -1;

  function remedir() { qs = quadros(); }

  /** liga o roteiro de entrada: os pontos à vista acendem um a um */
  function acender(agora) { inicio = agora; }

  let ultimoY = tela.y;
  function quadro(dt, agora) {
    let alvo = interpolar(qs, tela.y);
    // salto grande (âncora, recarregar no meio): o globo vai direto, sem atravessar a tela
    const salto = Math.abs(tela.y - ultimoY) > tela.h * 1.5;
    ultimoY = tela.y;
    if (tela.celular && L.servicos?.blocos.length) {
      // no celular o primeiro serviço empurra o globo para cima e ele sai com ele:
      // o globo nunca fica atrás de texto nem volta por cima dele
      const topoNaTela = L.servicos.blocos[0].topo - tela.y;
      alvo.cy = Math.min(alvo.cy, topoNaTela - 28 - alvo.r);
    }
    // balanço lento e limitado (nunca acumula): o globo está vivo mesmo parado
    alvo.lon += reduzido ? 0 : Math.sin(agora * 0.16) * 4;
    const k = reduzido || salto ? 1e3 : 7.5;
    for (const c of ['cx', 'cy', 'r', 'lat', 'lon']) atual[c] = amortecer(atual[c], alvo[c], k, dt);
    // o giro da mão (arrasto.js) entra por cima do roteiro, sem suavização: o globo segue o dedo
    aplicado.cx = atual.cx;
    aplicado.cy = atual.cy;
    aplicado.r = atual.r;
    aplicado.lat = atual.lat + giro.lat;
    aplicado.lon = atual.lon + giro.lon;
    globo.aplicar(aplicado);

    // luz dos pontos
    for (let i = 0; i < N; i++) {
      globo.projetar(i, ponto);
      const naTela = ponto.y > -40 && ponto.y < tela.h + 40;
      if (!aceso[i] && inicio >= 0 && ponto.face > 0.18 && naTela) {
        const passou = agora - inicio;
        // entrada: um ponto a cada 110 ms, do oeste para o leste
        if (passou > 0.55 + ordemOeste[i] * 0.11 || tela.y > 40) aceso[i] = true;
      }
      alvoBrilho[i] = aceso[i] ? 1 : 0;
    }
    for (let i = 0; i < N; i++) {
      const sobe = alvoBrilho[i] > globo.brilho[i];
      globo.brilho[i] = reduzido ? alvoBrilho[i] : amortecer(globo.brilho[i], alvoBrilho[i], sobe ? 5 : 3.5, dt);
    }
  }

  const visivel = () => atual.cx + atual.r > -80 && atual.cx - atual.r < tela.w + 80
    && atual.cy + atual.r > -80 && atual.cy - atual.r < tela.h + 80;

  return { quadro, remedir, acender, visivel, atual, giro };
}
