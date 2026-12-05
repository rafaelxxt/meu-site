// Sair do painel: apaga o cookie de sessão.
import { json, soMetodos, origemConfere } from '../_lib/http.js';
import { cookieSaida } from '../_lib/auth.js';

export default async function handler(req, res) {
  if (!soMetodos(req, res, ['POST'])) return;
  if (!origemConfere(req)) return json(res, 403, { erro: 'Origem não permitida.' });
  return json(res, 200, { ok: true }, { 'Set-Cookie': cookieSaida() });
}
