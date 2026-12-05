// Gera as credenciais do painel: o hash da senha (ADMIN_SENHA_HASH) e um SESSION_SECRET.
// Uso: node scripts/senha.mjs "sua senha"
import { hashSenha } from '../api/_lib/auth.js';
import { randomBytes } from 'node:crypto';

const senha = process.argv[2];

if (!senha || senha.length < 10) {
  console.log('Uso: node scripts/senha.mjs "sua senha"');
  console.log('A senha precisa ter pelo menos 10 caracteres.');
  process.exit(1);
}

console.log('Cole estas variáveis na Vercel (Settings → Environment Variables):\n');
console.log('ADMIN_SENHA_HASH=' + hashSenha(senha));
console.log('SESSION_SECRET=' + randomBytes(32).toString('hex'));
console.log('\nNunca faça commit desses valores.');
