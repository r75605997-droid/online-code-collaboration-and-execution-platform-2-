-- CodeSync PostgreSQL Schema on Supabase

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.users (
  id bigint generated always as identity primary key,
  full_name text not null,
  username text not null unique check (username = lower(username)),
  email text not null unique check (email = lower(email)),
  password_hash text not null,
  avatar text not null default '',
  bio text not null default '',
  preferred_language text not null default 'javascript'
    check (preferred_language in ('c', 'cpp', 'java', 'python', 'javascript')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger users_set_updated_at
  before update on public.users
  for each row
  execute function public.set_updated_at();

create table if not exists public.rooms (
  id bigint generated always as identity primary key,
  room_id text not null unique check (room_id = upper(room_id)),
  room_name text not null,
  host_id bigint not null references public.users(id) on delete cascade,
  language text not null default 'javascript'
    check (language in ('c', 'cpp', 'java', 'python', 'javascript')),
  current_code text not null default '',
  status text not null default 'active' check (status in ('active', 'archived')),
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists rooms_host_id_idx on public.rooms (host_id);
create index if not exists rooms_status_activity_idx on public.rooms (status, last_activity_at desc);

create trigger rooms_set_updated_at
  before update on public.rooms
  for each row
  execute function public.set_updated_at();

create table if not exists public.room_participants (
  room_id bigint not null references public.rooms(id) on delete cascade,
  user_id bigint not null references public.users(id) on delete cascade,
  role text not null default 'member' check (role in ('host', 'member')),
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create index if not exists room_participants_user_id_idx on public.room_participants (user_id);

create table if not exists public.projects (
  id bigint generated always as identity primary key,
  project_name text not null,
  owner_id bigint not null references public.users(id) on delete cascade,
  room_ref_id bigint references public.rooms(id) on delete set null,
  room_id_code text,
  language text not null check (language in ('c', 'cpp', 'java', 'python', 'javascript')),
  source_code text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_owner_updated_idx on public.projects (owner_id, updated_at desc);
create index if not exists projects_room_ref_id_idx on public.projects (room_ref_id);

create trigger projects_set_updated_at
  before update on public.projects
  for each row
  execute function public.set_updated_at();

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  room_ref_id bigint not null references public.rooms(id) on delete cascade,
  sender_id bigint not null references public.users(id) on delete cascade,
  message text not null,
  timestamp timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists messages_room_timestamp_idx on public.messages (room_ref_id, timestamp asc);
create index if not exists messages_sender_id_idx on public.messages (sender_id);

alter table public.users enable row level security;
alter table public.rooms enable row level security;
alter table public.room_participants enable row level security;
alter table public.projects enable row level security;
alter table public.messages enable row level security;

revoke all on table public.users from anon, authenticated;
revoke all on table public.rooms from anon, authenticated;
revoke all on table public.room_participants from anon, authenticated;
revoke all on table public.projects from anon, authenticated;
revoke all on table public.messages from anon, authenticated;
