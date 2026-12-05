// Aplica db/schema.sql no banco da Neon. Lê DATABASE_URL do ambiente ou de .env.local.
// Uso: npm run banco
import { readFileSync, existsSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';

if (existsSync('.env.local')) {
  for (const linha of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
    const achado = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (achado && !process.env[achado[1]]) {
      process.env[achado[1]] = achado[2].replace(/^["']|["']$/g, '');
    }
  }
}

// schema é migração: usa a conexão direta (sem pooler), como recomenda a Neon
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error('Defina DATABASE_URL (ou DATABASE_URL_UNPOOLED) em .env.local — a connection string da Neon.');
  process.exit(1);
}

const sql = neon(url);
const comandos = readFileSync('db/schema.sql', 'utf8')
  .split(';')
  .map((c) => c.trim())
  .filter((c) => c && !/^(--.*\s*)+$/.test(c));

for (const comando of comandos) await sql.query(comando);
console.log(`Schema aplicado (${comandos.length} comandos). Tabelas: avaliacoes, tentativas_login.`);
