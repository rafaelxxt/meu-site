// Avaliações: busca as aprovadas quando a seção se aproxima da tela e envia a nova (sempre pendente).
// O servidor revalida tudo; aqui a validação é só conveniência. O texto entra por textContent, nunca HTML.
const API = '/api/avaliacoes';
const NS = 'http://www.w3.org/2000/svg';
const ESTRELA = 'M10 1.4l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L1.6 7.5l5.8-.8z';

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

function estrelasSvg(nota) {
  const caixa = document.createElement('span');
  caixa.className = 'avaliacao__estrelas';
  caixa.setAttribute('aria-label', `${nota} de 5 estrelas`);
  for (let i = 1; i <= 5; i += 1) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('aria-hidden', 'true');
    if (i > nota) svg.classList.add('vazia');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', ESTRELA);
    svg.append(path);
    caixa.append(svg);
  }
  return caixa;
}

export function iniciarAvaliacoes() {
  const secao = document.querySelector('#avaliacoes');
  const form = secao?.querySelector('[data-avaliacao-form]');
  if (!secao || !form) return;

  const lista = secao.querySelector('[data-avaliacoes-lista]');
  const estado = secao.querySelector('[data-avaliacoes-estado]');
  const ok = form.querySelector('[data-ok]');
  const aviso = form.querySelector('[data-aviso]');
  const botao = form.querySelector('button[type="submit"]');
  const grupos = {
    nome: form.querySelector('[name="nome"]').closest('.campo'),
    nota: form.querySelector('.estrelas'),
    comentario: form.querySelector('[name="comentario"]').closest('.campo'),
  };
  const inicio = performance.now();
  let jaCarregou = false;

  function mostrar(avaliacoes) {
    lista.textContent = '';
    if (!Array.isArray(avaliacoes) || avaliacoes.length === 0) {
      const vazio = document.createElement('p');
      vazio.className = 'avaliacoes__estado';
      vazio.textContent = 'Ainda não há avaliações publicadas.';
      lista.append(vazio);
      return;
    }
    for (const avaliacao of avaliacoes) {
      const item = document.createElement('article');
      item.className = 'avaliacao';
      const texto = document.createElement('p');
      texto.className = 'avaliacao__texto';
      texto.textContent = String(avaliacao.comentario ?? '');
      const nome = document.createElement('p');
      nome.className = 'avaliacao__nome';
      nome.textContent = String(avaliacao.nome ?? '');
      item.append(estrelasSvg(Number(avaliacao.nota)), texto, nome);
      lista.append(item);
    }
  }

  async function carregar() {
    if (jaCarregou) return;
    jaCarregou = true;
    try {
      const resposta = await fetch(API, { headers: { Accept: 'application/json' } });
      if (!resposta.ok) throw new Error('falha');
      const dados = await resposta.json();
      mostrar(dados.avaliacoes);
    } catch {
      jaCarregou = false;
      if (estado) estado.textContent = 'Não foi possível carregar as avaliações agora.';
    }
  }

  if ('IntersectionObserver' in window) {
    const observa = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) {
        observa.disconnect();
        carregar();
      }
    }, { rootMargin: '600px 0px' });
    observa.observe(secao);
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

    botao.disabled = true;
    form.setAttribute('aria-busy', 'true');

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
        ? 'As avaliações estão temporariamente indisponíveis.'
        : corpo.erro || 'Não foi possível enviar agora. Tente de novo em instantes.';
      aviso.textContent = mensagem;
      aviso.hidden = false;
      aviso.classList.remove('is-aceso');
      void aviso.offsetWidth;
      aviso.classList.add('is-aceso');
      aviso.focus();
    } catch {
      aviso.textContent = 'Sem conexão agora. Tente de novo em instantes.';
      aviso.hidden = false;
    } finally {
      botao.disabled = false;
      form.removeAttribute('aria-busy');
    }
  });
}
