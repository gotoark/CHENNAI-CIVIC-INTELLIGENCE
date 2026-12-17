-- Chennai Civic Intelligence — Supabase PostgreSQL Schema
-- Run this SQL in your Supabase SQL Editor to enable persistent storage.

create extension if not exists "pgcrypto";

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  reference_number text not null unique,
  complaint_text text not null,
  language text not null default 'Tanglish',
  issue_category text not null,
  location text,
  street_name text,
  landmark text,
  department text not null,
  urgency text not null,
  sentiment text not null default 'CONCERNED',
  recommended_action text not null,
  confidence numeric(4, 3) not null default 0.0,
  model_reasoning text,
  status text not null default 'REVIEW_PENDING',
  latitude double precision,
  longitude double precision,
  contact_name text,
  contact_phone text,
  is_demo boolean not null default false,
  ai_source text not null default 'adaption-labs',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.complaint_images (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  image_url text not null,
  file_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.complaint_updates (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  status text not null,
  notes text not null,
  updated_by text not null default 'System',
  created_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  role text not null default 'REVIEWER',
  department text,
  created_at timestamptz not null default now()
);

create index if not exists idx_complaints_reference_number on public.complaints(reference_number);
create index if not exists idx_complaints_status on public.complaints(status);
create index if not exists idx_complaints_urgency on public.complaints(urgency);
create index if not exists idx_complaints_category on public.complaints(issue_category);
create index if not exists idx_complaints_created_at on public.complaints(created_at desc);
create index if not exists idx_complaint_updates_complaint_id on public.complaint_updates(complaint_id);

-- Keep updated_at automatically current on updates
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_complaints_updated_at on public.complaints;
create trigger trg_complaints_updated_at
before update on public.complaints
for each row execute function public.set_updated_at();

-- Enable Row Level Security (server uses SUPABASE_SERVICE_ROLE_KEY via /api/*)
alter table public.complaints enable row level security;
alter table public.complaint_images enable row level security;
alter table public.complaint_updates enable row level security;
alter table public.admin_users enable row level security;

-- Explicit schema & table grants for Supabase API roles
grant usage on schema public to anon, authenticated, service_role;
grant all on table public.complaints to service_role;
grant all on table public.complaint_images to service_role;
grant all on table public.complaint_updates to service_role;
grant all on table public.admin_users to service_role;
grant select on table public.complaints to anon, authenticated;
grant select on table public.complaint_images to anon, authenticated;
grant select on table public.complaint_updates to anon, authenticated;

-- Optional: Allow public read-only access to non-PII complaint summaries if querying via anon key
create policy "Allow public read complaints"
  on public.complaints for select
  using (true);

create policy "Allow public read complaint updates"
  on public.complaint_updates for select
  using (true);

create policy "Allow public read complaint images"
  on public.complaint_images for select
  using (true);
