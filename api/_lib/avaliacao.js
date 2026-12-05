// Validação da avaliação — usada no servidor (a do navegador é só conveniência).
const CONTROLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

export function validarAvaliacao(dados = {}) {
  const erros = {};
  const nome = String(dados.nome ?? '').replace(/\s+/g, ' ').trim();
  const comentario = String(dados.comentario ?? '').replace(/\r\n/g, '\n').trim();
  const nota = Number(dados.nota);

  if (nome.length < 2 || nome.length > 60) erros.nome = 'Informe um nome de 2 a 60 caracteres.';
  if (CONTROLE.test(nome)) erros.nome = 'O nome tem caracteres inválidos.';
  if (!Number.isInteger(nota) || nota < 1 || nota > 5) erros.nota = 'Escolha uma nota de 1 a 5 estrelas.';
  if (comentario.length < 10 || comentario.length > 600) erros.comentario = 'O comentário precisa ter de 10 a 600 caracteres.';
  if (CONTROLE.test(comentario)) erros.comentario = 'O comentário tem caracteres inválidos.';

  return {
    ok: Object.keys(erros).length === 0,
    valor: { nome, nota, comentario },
    erros,
  };
}
