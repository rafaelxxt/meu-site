// Avaliações: busca as aprovadas quando a seção se aproxima da tela e envia a nova (sempre pendente).
// O servidor revalida tudo; aqui a validação é só conveniência. O texto entra por textContent, nunca HTML.
const API = '/api/avaliacoes';
const NS = 'http://www.w3.org/2000/svg';
const ESTRELA = 'M10 1.4l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L1.6 7.5l5.8-.8z';
const DATA = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: 'numeric' });
const ROTULO_ENVIO = 'Enviar avaliação';

const validos = {
  nome: (v) => {
    const t = v.replace(/\s+/g, ' ').trim();
    return t.length >= 2 && t.length <= 60;
  },
  comentario: (v) => {
    const t = v.trim();
    return t.length >= 10 && t.length <= 600;
  },
};

function svgEstrela() {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', ESTRELA);
  svg.append(path);
  return svg;
}

function estrelasSvg(nota, classe = 'avaliacao__estrelas') {
  const caixa = document.createElement('span');
  caixa.className = classe;
  caixa.setAttribute('aria-label', `${nota} de 5 estrelas`);
  for (let i = 1; i <= 5; i += 1) {
    const svg = svgEstrela();
    if (i > nota) svg.classList.add('vazia');
    caixa.append(svg);
  }
  return caixa;
}

function estrelasMedia(media) {
  const caixa = document.createElement('span');
  caixa.className = 'estrelas-media';
  const base = document.createElement('span');
  base.className = 'estrelas-media__base';
  const cheio = document.createElement('span');
  cheio.className = 'estrelas-media__cheio';
  for (let i = 0; i < 5; i += 1) {
    base.append(svgEstrela());
    cheio.append(svgEstrela());
  }
  const parte = Math.max(0, Math.min(5, media)) / 5;
  cheio.style.width = `${(parte * 100).toFixed(2)}%`;
  caixa.append(base, cheio);
  return caixa;
}

const notaTexto = (n) => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function dataTexto(iso) {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return '';
  return DATA.format(data).replace(/\./g, '');
}

function iniciais(nome) {
  const partes = String(nome).trim().split(/\s+/).filter(Boolean);
  const primeira = partes[0]?.[0] ?? '';
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primeira + ultima).toUpperCase();
}

export function iniciarAvaliacoes() {
  const secao = document.querySelector('#avaliacoes');
  const form = secao?.querySelector('[data-avaliacao-form]');
  if (!secao || !form) return;

  const lista = secao.querySelector('[data-avaliacoes-lista]');
  const estado = secao.querySelector('[data-avaliacoes-estado]');
  const resumo = secao.querySelector('[data-avaliacoes-resumo]');
  const mediaEl = secao.querySelector('[data-avaliacoes-media]');
  const estrelasEl = secao.querySelector('[data-avaliacoes-estrelas]');
  const contagemEl = secao.querySelector('[data-avaliacoes-contagem]');
  const ok = form.querySelector('[data-ok]');
  const aviso = form.querySelector('[data-aviso]');
  const botao = form.querySelector('button[type="submit"]');
  const rola = botao?.querySelector('.rola');
  const grupos = {
    nome: form.querySelector('[name="nome"]').closest('.campo'),
    nota: form.querySelector('.estrelas'),
    comentario: form.querySelector('[name="comentario"]').closest('.campo'),
  };
  const inicio = performance.now();
  const fino = window.matchMedia('(hover: hover) and (pointer: fine)');
  let jaCarregou = false;
  let enviando = false;

  const podeInclinar = () => fino.matches && !document.documentElement.classList.contains('reduzido');

  // entrada dos cartões por marco, uma vez, em cascata
  const observa = 'IntersectionObserver' in window
    ? new IntersectionObserver((entradas) => {
      for (const entrada of entradas) {
        if (!entrada.isIntersecting) continue;
        entrada.target.classList.add('is-visivel');
        observa.unobserve(entrada.target);
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 })
    : null;

  function inclinar(plano) {
    plano.addEventListener('pointermove', (evento) => {
      if (!podeInclinar()) return;
      const caixa = plano.getBoundingClientRect();
      const px = (evento.clientX - caixa.left) / caixa.width - 0.5;
      const py = (evento.clientY - caixa.top) / caixa.height - 0.5;
      plano.style.setProperty('--ry', `${(px * 7).toFixed(2)}deg`);
      plano.style.setProperty('--rx', `${(-py * 5).toFixed(2)}deg`);
      plano.style.setProperty('--mx', `${((evento.clientX - caixa.left) / caixa.width) * 100}%`);
      plano.style.setProperty('--my', `${((evento.clientY - caixa.top) / caixa.height) * 100}%`);
      plano.classList.add('is-inclinado');
    });
    plano.addEventListener('pointerleave', () => {
      plano.classList.remove('is-inclinado');
      plano.style.setProperty('--rx', '0deg');
      plano.style.setProperty('--ry', '0deg');
    });
  }

  function cartao(avaliacao, indice) {
    const nota = Math.max(1, Math.min(5, Math.round(Number(avaliacao.nota) || 0)));
    const nome = String(avaliacao.nome ?? '').trim();

    const item = document.createElement('article');
    item.className = 'avaliacao';
    item.style.setProperty('--i', String(indice));

    const plano = document.createElement('div');
    plano.className = 'avaliacao__plano';

    const topo = document.createElement('header');
    topo.className = 'avaliacao__topo';
    topo.append(estrelasSvg(nota));

    const data = dataTexto(avaliacao.criado_em ?? avaliacao.aprovada_em);
    if (data) {
      const quando = document.createElement('time');
      quando.className = 'avaliacao__data';
      quando.dateTime = String(avaliacao.criado_em ?? avaliacao.aprovada_em);
      quando.textContent = data;
      topo.append(quando);
    }

    const texto = document.createElement('p');
    texto.className = 'avaliacao__texto';
    texto.textContent = String(avaliacao.comentario ?? '');

    const pe = document.createElement('footer');
    pe.className = 'avaliacao__pe';
    const sigla = document.createElement('span');
    sigla.className = 'avaliacao__iniciais';
    sigla.setAttribute('aria-hidden', 'true');
    sigla.textContent = iniciais(nome);
    const quem = document.createElement('span');
    quem.className = 'avaliacao__nome';
    quem.textContent = nome;
    pe.append(sigla, quem);

    plano.append(topo, texto, pe);
    item.append(plano);
    inclinar(plano);

    if (observa) observa.observe(item);
    else item.classList.add('is-visivel');
    return item;
  }

  function mostrar(avaliacoes, agregado) {
    lista.textContent = '';
    const itens = Array.isArray(avaliacoes) ? avaliacoes : [];

    if (itens.length === 0) {
      resumo.hidden = true;
      const vazio = document.createElement('p');
      vazio.className = 'avaliacoes__estado';
      vazio.textContent = 'Ainda não há avaliações publicadas.';
      lista.append(vazio);
      return;
    }

    const total = Number(agregado?.total);
    const media = Number(agregado?.media);
    if (resumo && itens.length) {
      const mediaFinal = Number.isFinite(media) && media > 0 ? media : itens.reduce((s, a) => s + Number(a.nota || 0), 0) / itens.length;
      const totalFinal = Number.isFinite(total) && total > 0 ? total : itens.length;
      mediaEl.textContent = notaTexto(mediaFinal);
      estrelasEl.textContent = '';
      estrelasEl.append(estrelasMedia(mediaFinal));
      contagemEl.textContent = `${totalFinal} ${totalFinal === 1 ? 'avaliação publicada' : 'avaliações publicadas'}`;
      resumo.hidden = false;
    }

    itens.forEach((avaliacao, indice) => lista.append(cartao(avaliacao, indice)));
  }

  async function carregar() {
    if (jaCarregou) return;
    jaCarregou = true;
    try {
      const resposta = await fetch(API, { headers: { Accept: 'application/json' } });
      if (!resposta.ok) throw new Error('falha');
      const dados = await resposta.json();
      mostrar(dados.avaliacoes, dados.resumo);
    } catch {
      jaCarregou = false;
      if (estado) estado.textContent = 'Não foi possível carregar as avaliações agora.';
    }
  }

  if ('IntersectionObserver' in window) {
    const aproxima = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) {
        aproxima.disconnect();
        carregar();
      }
    }, { rootMargin: '600px 0px' });
    aproxima.observe(secao);
  } else {
    carregar();
  }

  function erroDe(campo, mensagem) {
    campo.classList.toggle('is-erro', !!mensagem);
    const alvo = campo.querySelector('.campo__erro');
    if (alvo) alvo.textContent = mensagem;
    const controle = campo.querySelector('input:not([type="radio"]), textarea, input[type="radio"]');
    if (controle) controle.setAttribute('aria-invalid', mensagem ? 'true' : 'false');
    return !mensagem;
  }

  function notaEscolhida() {
    return Number(form.querySelector('input[name="nota"]:checked')?.value || 0);
  }

  function limparCampo(campo) {
    campo.classList.remove('is-erro', 'is-treme');
    const alvo = campo.querySelector('.campo__erro');
    if (alvo) alvo.textContent = '';
  }

  function rotulo(texto) {
    if (!rola) return;
    rola.dataset.texto = texto;
    rola.querySelectorAll('.rola__a, .rola__b').forEach((el) => { el.textContent = texto; });
  }

  function ocupado(estadoOcupado) {
    botao.disabled = estadoOcupado;
    botao.classList.toggle('is-ocupado', estadoOcupado);
    if (estadoOcupado) {
      botao.setAttribute('aria-busy', 'true');
      form.setAttribute('aria-busy', 'true');
      rotulo('Enviando avaliação…');
    } else {
      botao.removeAttribute('aria-busy');
      form.removeAttribute('aria-busy');
      rotulo(ROTULO_ENVIO);
    }
  }

  form.querySelectorAll('.campo__input').forEach((el) => {
    el.addEventListener('input', () => {
      el.closest('.campo').classList.toggle('is-cheio', el.value.length > 0);
      if (el.closest('.campo').classList.contains('is-erro')) limparCampo(el.closest('.campo'));
    });
  });

  form.querySelectorAll('input[name="nota"]').forEach((radio) => {
    radio.addEventListener('change', () => limparCampo(grupos.nota));
  });

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (enviando) return;
    ok.hidden = true;
    aviso.hidden = true;

    const nome = form.querySelector('[name="nome"]').value;
    const comentario = form.querySelector('[name="comentario"]').value;
    const nota = notaEscolhida();

    const resultados = [
      erroDe(grupos.nome, validos.nome(nome) ? '' : 'Informe um nome de 2 a 60 caracteres.'),
      erroDe(grupos.comentario, validos.comentario(comentario) ? '' : 'O comentário precisa ter de 10 a 600 caracteres.'),
      erroDe(grupos.nota, nota >= 1 && nota <= 5 ? '' : 'Escolha uma nota de 1 a 5 estrelas.'),
    ];
    if (resultados.includes(false)) {
      const primeiro = [grupos.nome, grupos.comentario, grupos.nota].find((g) => g.classList.contains('is-erro'));
      primeiro.classList.add('is-treme');
      primeiro.querySelector('input, textarea')?.focus();
      return;
    }

    enviando = true;
    ocupado(true);

    try {
      const resposta = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          nome: nome.trim(),
          nota,
          comentario: comentario.trim(),
          site: form.querySelector('[name="site"]').value,
          ms: Math.round(performance.now() - inicio),
        }),
      });

      if (resposta.status === 201) {
        form.reset();
        form.querySelectorAll('.campo').forEach((c) => c.classList.remove('is-cheio', 'is-erro', 'is-treme'));
        limparCampo(grupos.nota);
        ok.hidden = false;
        ok.focus();
        return;
      }

      let corpo = {};
      try { corpo = await resposta.json(); } catch { /* resposta sem corpo */ }
      if (resposta.status === 422 && corpo.erros) {
        if (corpo.erros.nome) erroDe(grupos.nome, corpo.erros.nome);
        if (corpo.erros.comentario) erroDe(grupos.comentario, corpo.erros.comentario);
        if (corpo.erros.nota) erroDe(grupos.nota, corpo.erros.nota);
        return;
      }
      const mensagem = resposta.status === 503
        ? 'As avaliações estão temporariamente indisponíveis. Tente de novo em instantes.'
        : corpo.erro || 'Não foi possível enviar agora. Tente de novo em instantes.';
      aviso.textContent = mensagem;
      aviso.hidden = false;
      aviso.classList.remove('is-aceso');
      void aviso.offsetWidth;
      aviso.classList.add('is-aceso');
      aviso.focus();
    } catch {
      aviso.textContent = 'Sem conexão agora. Confira a internet e tente de novo.';
      aviso.hidden = false;
      aviso.focus();
    } finally {
      enviando = false;
      ocupado(false);
    }
  });
}
