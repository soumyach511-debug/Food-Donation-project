-- Central Food Rescue Control Centre schema extensions & Realtime publication

alter table public.donations
  add column if not exists establishment_name text,
  add column if not exists establishment_type text default 'Restaurant',
  add column if not exists urgency_level text default 'Normal',
  add column if not exists estimated_collection_minutes integer default 22,
  add column if not exists assigned_volunteer_id uuid references public.profiles(id),
  add column if not exists assigned_at timestamptz;

alter table public.volunteer_assignments
  add column if not exists collection_status text not null default 'Pending',
  add column if not exists assignment_time timestamptz default now(),
  add column if not exists collected_at timestamptz,
  add column if not exists completed_at timestamptz,
  add column if not exists added_to_inventory boolean not null default false;

create table if not exists public.central_inventory (
  id uuid primary key default gen_random_uuid(),
  donation_id uuid references public.donations(id) on delete set null,
  assignment_id uuid references public.volunteer_assignments(id) on delete set null,
  food_name text not null,
  food_category text not null,
  establishment_name text not null,
  quantity_collected_kg numeric(10,2) not null check (quantity_collected_kg > 0),
  collection_time timestamptz not null default now(),
  safe_consumption_deadline timestamptz not null,
  storage_conditions text not null,
  available_quantity_kg numeric(10,2) not null check (available_quantity_kg >= 0),
  distributed_quantity_kg numeric(10,2) not null default 0 check (distributed_quantity_kg >= 0),
  remaining_quantity_kg numeric(10,2) generated always as (greatest(0, available_quantity_kg - distributed_quantity_kg)) stored,
  created_at timestamptz not null default now()
);

create table if not exists public.distribution_centres (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  centre_type text not null,
  address text not null,
  city text not null,
  latitude double precision not null,
  longitude double precision not null,
  contact_phone text,
  daily_capacity_beneficiaries integer not null default 200
);

create table if not exists public.distributions (
  id uuid primary key default gen_random_uuid(),
  inventory_item_id uuid not null references public.central_inventory(id) on delete cascade,
  distribution_centre_id uuid not null references public.distribution_centres(id) on delete cascade,
  assigned_volunteer_id uuid references public.profiles(id),
  quantity_allocated_kg numeric(10,2) not null check (quantity_allocated_kg > 0),
  distribution_status text not null default 'Awaiting Distribution',
  beneficiaries_served integer not null default 0,
  allocated_at timestamptz not null default now(),
  distributed_at timestamptz
);

alter table public.central_inventory enable row level security;
alter table public.distribution_centres enable row level security;
alter table public.distributions enable row level security;

create policy "inventory readable" on public.central_inventory for select using (auth.uid() is not null);
create policy "centres readable" on public.distribution_centres for select using (true);
create policy "distributions readable" on public.distributions for select using (auth.uid() is not null);

-- Enable Supabase Realtime replication for live Control Centre synchronization
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table
      public.donations,
      public.donation_requests,
      public.volunteer_assignments,
      public.central_inventory,
      public.distributions,
      public.notifications;
  end if;
exception when others then
  null;
end $$;
