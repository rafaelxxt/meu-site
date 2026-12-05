// Utilidades das funções serverless: resposta JSON, leitura de corpo e IP.
// Nada aqui confia no cliente: tudo é revalidado no servidor.
import { createHash } from 'node:crypto';

export function json(res, status, corpo, cabecalhos = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [chave, valor] of Object.entries(cabecalhos)) res.setHeader(chave, valor);
  res.end(JSON.stringify(corpo));
}

export function soMetodos(req, res, permitidos) {
  if (permitidos.includes(req.method)) return true;
  res.setHeader('Allow', permitidos.join(', '));
  json(res, 405, { erro: 'Método não permitido.' });
  return false;
}

export async function lerCorpo(req, limite = 8 * 1024) {
  // Na Vercel o corpo pode chegar já interpretado; no middleware local chega como fluxo.
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const tipo = String(req.headers['content-type'] || '');
  if (!tipo.includes('application/json')) {
    throw Object.assign(new Error('Formato inválido.'), { status: 415 });
  }
  const partes = [];
  let tamanho = 0;
  for await (const parte of req) {
    tamanho += parte.length;
    if (tamanho > limite) throw Object.assign(new Error('Envio grande demais.'), { status: 413 });
    partes.push(parte);
  }
  try {
    const dados = JSON.parse(Buffer.concat(partes).toString('utf8') || '{}');
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) throw new Error();
    return dados;
  } catch {
    throw Object.assign(new Error('JSON inválido.'), { status: 400 });
  }
}

export function ipDe(req) {
  const encaminhado = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return encaminhado || req.socket?.remoteAddress || 'desconhecido';
}

/** IP nunca é guardado cru: vira hash com sal do servidor (SESSION_SECRET). */
export function hashIp(req) {
  return createHash('sha256').update(`${ipDe(req)}|${process.env.SESSION_SECRET || 'sem-segredo'}`).digest('hex');
}

export function origemConfere(req) {
  // CSRF: a mutação de admin exige a origem do próprio site e o cabeçalho x-rs-admin.
  const origem = req.headers.origin;
  if (!origem) return false;
  try {
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    return new URL(origem).host === host;
  } catch {
    return false;
  }
}
