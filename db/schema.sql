-- Banco de avaliações da RS DIGITAL (Neon / Postgres).
-- Rode uma vez no editor SQL da Neon (Dashboard → SQL Editor).

create table if not exists avaliacoes (
  id bigint generated always as identity primary key,
  nome text not null,
  nota smallint not null check (nota between 1 and 5),
  comentario text not null,
  status text not null default 'pendente' check (status in ('pendente', 'aprovada', 'rejeitada')),
  ip_hash text,
  criado_em timestamptz not null default now(),
  aprovada_em timestamptz
);

create index if not exists avaliacoes_status_criado on avaliacoes (status, criado_em desc);
create index if not exists avaliacoes_ip_criado on avaliacoes (ip_hash, criado_em desc);

-- tentativas de login do painel (limite por IP)
create table if not exists tentativas_login (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  criado_em timestamptz not null default now()
);

create index if not exists tentativas_login_ip_criado on tentativas_login (ip_hash, criado_em desc);
