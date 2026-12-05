// Painel de moderação: login, listagem e ações (aprovar, rejeitar, excluir).
// Toda autorização é do servidor; aqui só se desenha o resultado, sempre com textContent.
const LISTA = '/api/admin/avaliacoes';
const LOGIN = '/api/admin/login';
const SAIR = '/api/admin/logout';

const acesso = document.querySelector('[data-acesso]');
const painel = document.querySelector('[data-painel]');
const form = document.querySelector('[data-login]');
const loginErro = document.querySelector('[data-login-erro]');
const contagem = document.querySelector('[data-contagem]');
const lista = document.querySelector('[data-lista]');
const painelErro = document.querySelector('[data-painel-erro]');
const botaoLogin = form.querySelector('button[type="submit"]');

async function pedir(url, opcoes = {}) {
  const resposta = await fetch(url, {
    ...opcoes,
    credentials: 'same-origin',
    headers: { Accept: 'application/json', ...(opcoes.headers || {}) },
  });
  let corpo = {};
  try { corpo = await resposta.json(); } catch { /* sem corpo */ }
  return { status: resposta.status, corpo };
}

function mensagem(alvo, texto) {
  alvo.textContent = texto;
  alvo.hidden = !texto;
}

function estrelas(nota) {
  const n = Math.max(0, Math.min(5, Number(nota) || 0));
  const caixa = document.createElement('span');
  caixa.className = 'admin__estrelas';
  caixa.setAttribute('aria-label', `${n} de 5 estrelas`);
  caixa.textContent = '★'.repeat(n) + '☆'.repeat(5 - n);
  return caixa;
}

function data(iso) {
  const quando = new Date(iso);
  if (Number.isNaN(quando.getTime())) return '';
  return quando.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function item(avaliacao) {
  const artigo = document.createElement('article');
  artigo.className = 'admin__item';

  const topo = document.createElement('div');
  topo.className = 'admin__item-topo';
  const nome = document.createElement('span');
  nome.className = 'admin__nome';
  nome.textContent = String(avaliacao.nome ?? '');
  const status = document.createElement('span');
  status.className = 'admin__status';
  status.dataset.status = String(avaliacao.status ?? '');
  status.textContent = String(avaliacao.status ?? '');
  const meta = document.createElement('span');
  meta.className = 'admin__meta';
  meta.textContent = data(avaliacao.criado_em);
  topo.append(nome, estrelas(avaliacao.nota), status, meta);

  const comentario = document.createElement('p');
  comentario.className = 'admin__comentario';
  comentario.textContent = String(avaliacao.comentario ?? '');

  const acoes = document.createElement('div');
  acoes.className = 'admin__acoes';
  const opcoes = avaliacao.status === 'aprovada'
    ? ['rejeitar', 'excluir']
    : avaliacao.status === 'rejeitada'
      ? ['aprovar', 'excluir']
      : ['aprovar', 'rejeitar', 'excluir'];
  for (const acao of opcoes) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'admin__acao';
    botao.dataset.acao = acao;
    botao.textContent = acao[0].toUpperCase() + acao.slice(1);
    botao.addEventListener('click', () => agir(avaliacao.id, acao, botao));
    acoes.append(botao);
  }

  artigo.append(topo, comentario, acoes);
  return artigo;
}

function desenhar(avaliacoes) {
  lista.textContent = '';
  const pendentes = avaliacoes.filter((a) => a.status === 'pendente').length;
  const aprovadas = avaliacoes.filter((a) => a.status === 'aprovada').length;
  const rejeitadas = avaliacoes.filter((a) => a.status === 'rejeitada').length;
  contagem.textContent = `${pendentes} pendente${pendentes === 1 ? '' : 's'} · ${aprovadas} aprovada${aprovadas === 1 ? '' : 's'} · ${rejeitadas} rejeitada${rejeitadas === 1 ? '' : 's'}`;
  if (avaliacoes.length === 0) {
    const vazio = document.createElement('p');
    vazio.className = 'admin__vazio';
    vazio.textContent = 'Nenhuma avaliação recebida ainda.';
    lista.append(vazio);
    return;
  }
  for (const avaliacao of avaliacoes) lista.append(item(avaliacao));
}

async function carregar() {
  mensagem(painelErro, '');
  const { status, corpo } = await pedir(LISTA);
  if (status === 200) {
    acesso.hidden = true;
    painel.hidden = false;
    desenhar(Array.isArray(corpo.avaliacoes) ? corpo.avaliacoes : []);
    return;
  }
  acesso.hidden = false;
  painel.hidden = true;
  if (status === 503) mensagem(loginErro, corpo.erro || 'Painel sem banco de dados configurado.');
}

async function agir(id, acao, botao) {
  botao.disabled = true;
  const { status, corpo } = await pedir(LISTA, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-rs-admin': '1' },
    body: JSON.stringify({ id, acao }),
  });
  if (status === 200) {
    await carregar();
    return;
  }
  botao.disabled = false;
  if (status === 401) {
    painel.hidden = true;
    acesso.hidden = false;
    mensagem(loginErro, 'Sessão expirada. Entre novamente.');
    return;
  }
  mensagem(painelErro, corpo.erro || 'Não foi possível concluir. Tente de novo.');
}

form.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  mensagem(loginErro, '');
  const senha = form.querySelector('[name="senha"]').value;
  if (!senha) {
    mensagem(loginErro, 'Digite a senha.');
    return;
  }
  botaoLogin.disabled = true;
  try {
    const { status, corpo } = await pedir(LOGIN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ senha }),
    });
    if (status === 200) {
      form.reset();
      await carregar();
      return;
    }
    mensagem(loginErro, corpo.erro || 'Não foi possível entrar.');
  } catch {
    mensagem(loginErro, 'Sem conexão agora. Tente de novo.');
  } finally {
    botaoLogin.disabled = false;
  }
});

document.querySelector('[data-sair]').addEventListener('click', async () => {
  try {
    await pedir(SAIR, { method: 'POST', headers: { 'x-rs-admin': '1' } });
  } finally {
    painel.hidden = true;
    acesso.hidden = false;
    form.reset();
    mensagem(loginErro, '');
  }
});

carregar();
