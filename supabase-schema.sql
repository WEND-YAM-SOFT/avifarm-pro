-- AviFarm Pro — Schéma Supabase
-- Copiez-collez ce code dans Supabase > SQL Editor > New query > Run

-- Table config (prix aliments, partagée entre tous)
create table if not exists config (
  id integer primary key default 1,
  "prixDemarrage" integer not null default 300,
  "prixCroissance" integer not null default 280,
  "prixFinition" integer not null default 260,
  updated_at timestamp default now()
);

-- Insérer la config par défaut
insert into config (id, "prixDemarrage", "prixCroissance", "prixFinition")
values (1, 300, 280, 260)
on conflict (id) do nothing;

-- Table bandes (toutes les données de l'élevage)
create table if not exists bandes (
  id integer primary key,
  nom text not null,
  lot text,
  data jsonb not null default '{}',
  updated_at timestamp default now()
);

-- Activer RLS (Row Level Security)
alter table config enable row level security;
alter table bandes enable row level security;

-- Politique : tous les utilisateurs connectés peuvent lire
create policy "Lecture pour utilisateurs connectés" on config
  for select using (auth.role() = 'authenticated');

create policy "Lecture pour utilisateurs connectés" on bandes
  for select using (auth.role() = 'authenticated');

-- Politique : tous les utilisateurs peuvent modifier les bandes
create policy "Écriture pour utilisateurs connectés" on bandes
  for all using (auth.role() = 'authenticated');

-- Politique : seulement les admins peuvent modifier la config
-- (géré côté application par le rôle dans user_metadata)
create policy "Écriture config pour tous connectés" on config
  for all using (auth.role() = 'authenticated');
