// Avaliações públicas: GET devolve só as aprovadas; POST recebe uma nova (sempre "pendente").
// Proteções: validação no servidor, limite por IP (4/hora), isca invisível e tempo mínimo de preenchimento.
import { json, soMetodos, lerCorpo, hashIp } from './_lib/http.js';
import { db } from './_lib/db.js';
import { validarAvaliacao } from './_lib/avaliacao.js';

export default async function handler(req, res) {
  if (!soMetodos(req, res, ['GET', 'POST'])) return;
  const sql = db();
  if (!sql) return json(res, 503, { erro: 'Avaliações indisponíveis no momento.' });

  try {
    if (req.method === 'GET') {
      const linhas = await sql`
        select id, nome, nota, comentario
        from avaliacoes
        where status = 'aprovada'
        order by aprovada_em desc nulls last, criado_em desc
        limit 24`;
      return json(res, 200, { avaliacoes: linhas });
    }

    let dados;
    try {
      dados = await lerCorpo(req);
    } catch (erro) {
      return json(res, erro.status || 400, { erro: 'Envio inválido.' });
    }

    const { ok, valor, erros } = validarAvaliacao(dados);
    if (!ok) return json(res, 422, { erros });

    const ip = hashIp(req);
    const [recentes] = await sql`
      select count(*)::int as total
      from avaliacoes
      where ip_hash = ${ip} and criado_em > now() - interval '1 hour'`;
    if (recentes.total >= 4) {
      return json(res, 429, { erro: 'Muitas avaliações em pouco tempo. Tente de novo mais tarde.' });
    }

    // isca (campo "site") preenchida ou envio rápido demais: guarda como rejeitada, sem avisar o robô
    const isca = String(dados.site ?? '').trim();
    const decorrido = Number(dados.ms);
    const suspeita = isca !== '' || !Number.isFinite(decorrido) || decorrido < 2500;

    await sql`
      insert into avaliacoes (nome, nota, comentario, status, ip_hash)
      values (${valor.nome}, ${valor.nota}, ${valor.comentario}, ${suspeita ? 'rejeitada' : 'pendente'}, ${ip})`;

    return json(res, 201, { ok: true });
  } catch (erro) {
    console.error('avaliacoes:', erro);
    return json(res, 500, { erro: 'Não foi possível concluir agora.' });
  }
}
