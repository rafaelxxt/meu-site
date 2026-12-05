// Sessão administrativa: senha conferida por scrypt, cookie HttpOnly assinado com HMAC.
// A senha nunca existe em texto no código: só o hash fica na variável ADMIN_SENHA_HASH.
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const COOKIE = 'rs_admin';
const DURACAO = 4 * 60 * 60 * 1000; // 4 horas

export function hashSenha(senha, sal = randomBytes(16).toString('hex')) {
  const chave = scryptSync(String(senha), sal, 64).toString('hex');
  return `scrypt$${sal}$${chave}`;
}

export function conferirSenha(senha, hash) {
  const partes = String(hash || '').split('$');
  if (partes.length !== 3 || partes[0] !== 'scrypt') return false;
  const [, sal, esperado] = partes;
  const alvo = Buffer.from(esperado, 'hex');
  if (!sal || alvo.length === 0) return false;
  const calculado = scryptSync(String(senha), sal, 64);
  return alvo.length === calculado.length && timingSafeEqual(calculado, alvo);
}

function segredo() {
  return process.env.SESSION_SECRET || '';
}

export function criarSessao() {
  if (!segredo()) return null;
  const exp = Date.now() + DURACAO;
  const assinatura = createHmac('sha256', segredo()).update(String(exp)).digest('hex');
  return `${exp}.${assinatura}`;
}

function lerCookie(req, nome) {
  for (const parte of String(req.headers.cookie || '').split(';')) {
    const [chave, ...valor] = parte.trim().split('=');
    if (chave === nome) return valor.join('=');
  }
  return null;
}

export function sessaoValida(req) {
  const token = lerCookie(req, COOKIE);
  if (!token || !segredo()) return false;
  const [exp, assinatura] = token.split('.');
  const quando = Number(exp);
  if (!Number.isFinite(quando) || quando < Date.now() || !assinatura) return false;
  const esperado = createHmac('sha256', segredo()).update(String(exp)).digest('hex');
  const a = Buffer.from(assinatura, 'hex');
  const b = Buffer.from(esperado, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

export function cookieSessao() {
  const token = criarSessao();
  if (!token) return null;
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DURACAO / 1000}`;
}

export function cookieSaida() {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}
