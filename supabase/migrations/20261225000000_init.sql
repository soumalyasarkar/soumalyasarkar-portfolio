create type public.project_category as enum ('development', 'design', 'art');

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 1 and 120),
  category public.project_category not null,
  summary text not null default '' check (char_length(summary) <= 300),
  body text not null default '',
  cover_path text,
  repo_url text check (repo_url ~ '^https://'),
  live_url text check (live_url ~ '^https://'),
  published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  path text not null,
  alt text not null default '',
  sort_order integer not null default 0
);
create index on public.project_images (project_id);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  message text not null check (char_length(message) between 1 and 5000),
  created_at timestamptz not null default now()
);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end $$;

create trigger projects_touch before update on public.projects
for each row execute function public.touch_updated_at();

alter table public.admins enable row level security;
alter table public.projects enable row level security;
alter table public.project_images enable row level security;
alter table public.contact_messages enable row level security;

revoke all on public.admins, public.projects, public.project_images, public.contact_messages from anon, authenticated;
grant select on public.projects, public.project_images to anon, authenticated;
grant insert, update, delete on public.projects, public.project_images to authenticated;
grant select, delete on public.contact_messages to authenticated;
grant insert on public.contact_messages to service_role;

create policy "read published" on public.projects for select
  using (published or public.is_admin());
create policy "admin writes" on public.projects for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "read images of published" on public.project_images for select
  using (public.is_admin() or exists (
    select 1 from public.projects p where p.id = project_id and p.published));
create policy "admin writes" on public.project_images for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "admin reads" on public.contact_messages for select to authenticated
  using (public.is_admin());
create policy "admin deletes" on public.contact_messages for delete to authenticated
  using (public.is_admin());

-- Public bucket: any file is reachable by anyone who has its URL, drafts included.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

create policy "admin manages media" on storage.objects for all to authenticated
  using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());
