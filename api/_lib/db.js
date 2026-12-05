// Banco de avaliações: Postgres na Neon (driver HTTP, sem pool). Sem DATABASE_URL,
// a resposta é 503 e o site mostra o estado "indisponível" — nada quebra.
import { neon } from '@neondatabase/serverless';

let cliente = null;

export function db() {
  if (cliente) return cliente;
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  cliente = neon(url);
  return cliente;
}
