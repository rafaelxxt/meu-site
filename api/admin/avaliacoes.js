// Moderação (protegida): GET lista todas; POST aprova, rejeita ou exclui uma avaliação.
// Exige sessão válida, origem do próprio site e o cabeçalho x-rs-admin (defesa extra contra CSRF).
import { json, soMetodos, lerCorpo, origemConfere } from '../_lib/http.js';
import { db } from '../_lib/db.js';
import { sessaoValida } from '../_lib/auth.js';

const ACOES = ['aprovar', 'rejeitar', 'excluir'];

export default async function handler(req, res) {
  if (!soMetodos(req, res, ['GET', 'POST'])) return;
  if (!sessaoValida(req)) return json(res, 401, { erro: 'Sessão expirada. Entre novamente.' });
  const sql = db();
  if (!sql) return json(res, 503, { erro: 'Banco de dados não configurado.' });

  try {
    if (req.method === 'GET') {
      const linhas = await sql`
        select id, nome, nota, comentario, status, criado_em, aprovada_em
        from avaliacoes
        order by case status when 'pendente' then 0 else 1 end, criado_em desc
        limit 200`;
      return json(res, 200, { avaliacoes: linhas });
    }

    if (!origemConfere(req) || req.headers['x-rs-admin'] !== '1') {
      return json(res, 403, { erro: 'Requisição não permitida.' });
    }

    let dados;
    try {
      dados = await lerCorpo(req, 2 * 1024);
    } catch (erro) {
      return json(res, erro.status || 400, { erro: 'Envio inválido.' });
    }
    const id = Number(dados.id);
    const acao = String(dados.acao ?? '');
    if (!Number.isInteger(id) || id <= 0 || !ACOES.includes(acao)) {
      return json(res, 422, { erro: 'Avaliação ou ação inválida.' });
    }

    if (acao === 'aprovar') {
      await sql`update avaliacoes set status = 'aprovada', aprovada_em = now() where id = ${id}`;
    } else if (acao === 'rejeitar') {
      await sql`update avaliacoes set status = 'rejeitada', aprovada_em = null where id = ${id}`;
    } else {
      await sql`delete from avaliacoes where id = ${id}`;
    }
    return json(res, 200, { ok: true });
  } catch (erro) {
    console.error('admin/avaliacoes:', erro);
    return json(res, 500, { erro: 'Não foi possível concluir agora.' });
  }
}
