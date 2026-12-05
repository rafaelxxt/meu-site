// Login do painel: senha conferida contra ADMIN_SENHA_HASH (scrypt), com limite de tentativas por IP.
import { json, soMetodos, lerCorpo, hashIp, origemConfere } from '../_lib/http.js';
import { db } from '../_lib/db.js';
import { conferirSenha, cookieSessao } from '../_lib/auth.js';

export default async function handler(req, res) {
  if (!soMetodos(req, res, ['POST'])) return;
  if (!origemConfere(req)) return json(res, 403, { erro: 'Origem não permitida.' });

  const hash = process.env.ADMIN_SENHA_HASH;
  if (!hash || !process.env.SESSION_SECRET) {
    console.warn('admin/login: ADMIN_SENHA_HASH ou SESSION_SECRET ausente.');
    return json(res, 503, { erro: 'Painel indisponível no momento.' });
  }
  if (!db()) {
    console.warn('admin/login: DATABASE_URL ausente.');
    return json(res, 503, { erro: 'Painel indisponível no momento.' });
  }

  let dados;
  try {
    dados = await lerCorpo(req, 2 * 1024);
  } catch (erro) {
    return json(res, erro.status || 400, { erro: 'Envio inválido.' });
  }
  const senha = String(dados.senha ?? '');
  if (!senha || senha.length > 200) return json(res, 401, { erro: 'Senha incorreta.' });

  const sql = db();
  const ip = hashIp(req);

  try {
    await sql`delete from tentativas_login where criado_em < now() - interval '1 day'`;
    const [tentativas] = await sql`
      select count(*)::int as total
      from tentativas_login
      where ip_hash = ${ip} and criado_em > now() - interval '15 minutes'`;
    if (tentativas.total >= 8) {
      return json(res, 429, { erro: 'Muitas tentativas. Aguarde 15 minutos.' });
    }

    if (!conferirSenha(senha, hash)) {
      await sql`insert into tentativas_login (ip_hash) values (${ip})`;
      return json(res, 401, { erro: 'Senha incorreta.' });
    }

    const cookie = cookieSessao();
    if (!cookie) return json(res, 503, { erro: 'Painel não configurado.' });
    return json(res, 200, { ok: true }, { 'Set-Cookie': cookie });
  } catch (erro) {
    console.error('admin/login:', erro);
    return json(res, 500, { erro: 'Não foi possível concluir agora.' });
  }
}
