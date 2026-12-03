create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  role text not null check (role in ('donor','ngo','volunteer','admin')),
  organization_name text,
  address text,
  city text,
  avatar_url text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  category text not null,
  food_type text not null check (food_type in ('Vegetarian','Non-Vegetarian','Vegan')),
  quantity numeric(10,2) not null check (quantity > 0),
  quantity_unit text not null check (quantity_unit in ('kg','servings','packets')),
  servings integer,
  preparation_time timestamptz,
  expiry_time timestamptz not null,
  pickup_deadline timestamptz,
  pickup_address text not null,
  city text not null,
  storage_requirements text,
  latitude double precision,
  longitude double precision,
  image_url text,
  status text not null default 'Available',
  created_at timestamptz not null default now()
);

create table if not exists public.donation_requests (
  id uuid primary key default gen_random_uuid(),
  donation_id uuid not null references public.donations(id) on delete cascade,
  ngo_id uuid not null references public.profiles(id) on delete cascade,
  requested_quantity numeric(10,2) check (requested_quantity > 0),
  beneficiaries integer,
  message text,
  status text not null default 'Pending',
  created_at timestamptz not null default now(),
  unique(donation_id, ngo_id)
);

create table if not exists public.volunteer_assignments (
  id uuid primary key default gen_random_uuid(),
  donation_id uuid not null references public.donations(id) on delete cascade,
  volunteer_id uuid references public.profiles(id),
  ngo_id uuid not null references public.profiles(id),
  status text not null default 'Available',
  pickup_address text,
  destination_address text,
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.donations enable row level security;
alter table public.donation_requests enable row level security;
alter table public.volunteer_assignments enable row level security;
alter table public.notifications enable row level security;

create policy "profiles readable" on public.profiles for select using (auth.uid() is not null);
create policy "own profile" on public.profiles for all using (auth.uid() = id);
create policy "donations readable" on public.donations for select using (true);
create policy "donors manage donations" on public.donations for all using (auth.uid() = donor_id);
create policy "ngo manage own requests" on public.donation_requests for all using (auth.uid() = ngo_id);
create policy "volunteers assigned tasks" on public.volunteer_assignments for all using (auth.uid() = volunteer_id);
create policy "own notifications" on public.notifications for all using (auth.uid() = user_id);
