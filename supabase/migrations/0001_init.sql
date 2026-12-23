-- SAKAN showroom — production schema for Supabase (Postgres).
-- Public visitors can read the catalogue and showroom only. Orders are written exclusively by
-- the create-order Edge Function (service role). Staff actions require a signed-in user whose
-- profile role is 'owner' or 'staff'. Customer data is never readable by the public.

create extension if not exists pgcrypto;

-- ---------- roles ----------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'staff' check (role in ('owner','staff')),
  created_at timestamptz not null default now()
);
create or replace function is_staff() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('owner','staff'));
$$;
create or replace view my_profile as select email, role from profiles where id = auth.uid();

-- ---------- catalogue ----------
create table if not exists categories (
  slug text primary key, name jsonb not null, blurb jsonb not null default '{}'::jsonb, "order" int not null default 0
);
create table if not exists products (
  id text primary key,
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(name) between 1 and 160),
  category text not null references categories(slug),
  price integer not null check (price >= 0),
  "compareAt" integer check ("compareAt" is null or "compareAt" >= 0),
  currency text not null default 'EGP',
  description jsonb not null default '{}'::jsonb,
  short jsonb not null default '{}'::jsonb,
  materials jsonb not null default '[]'::jsonb,
  dimensions jsonb not null default '{}'::jsonb,
  colors jsonb not null default '[]'::jsonb,
  sizes jsonb,
  stock integer not null default 0 check (stock >= 0),
  "leadTimeDays" integer,
  images jsonb not null default '[]'::jsonb,
  model text,
  tags jsonb,
  sample boolean not null default false,
  visible boolean not null default false,
  archived boolean not null default false,
  "createdAt" timestamptz not null default now()
);
create or replace view products_public as select * from products where visible and not archived;

-- site documents: showroom config, homepage content, settings (JSON, versioned by updated_at)
create table if not exists site_docs (
  key text primary key check (key in ('showroom','content','settings')),
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

-- ---------- customers & orders (private) ----------
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  name text not null, phone text not null unique, email text, city text, address text, notes text,
  created_at timestamptz not null default now()
);
create sequence if not exists order_seq start 24081;
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  number text unique not null default ('SK-' || nextval('order_seq')),
  created_at timestamptz not null default now(),
  customer_id uuid references customers(id),
  customer jsonb not null,
  notes text,
  lines jsonb not null,
  subtotal integer not null, delivery integer not null, total integer not null,
  payment text not null check (payment in ('cod','bank','online')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','awaiting_transfer','paid','refunded')),
  status text not null default 'pending' check (status in ('pending','confirmed','in_production','out_for_delivery','delivered','cancelled')),
  history jsonb not null default '[]'::jsonb,
  internal_notes text
);
create index if not exists orders_phone_idx on orders ((customer->>'phone'));

-- rate limiting for public functions
create table if not exists rate_hits (ip text not null, bucket text not null, at timestamptz not null default now());
create index if not exists rate_hits_idx on rate_hits (ip, bucket, at);

-- ---------- RLS ----------
alter table profiles enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table site_docs enable row level security;
alter table customers enable row level security;
alter table orders enable row level security;
alter table rate_hits enable row level security;

create policy "own profile" on profiles for select using (id = auth.uid());
create policy "public read categories" on categories for select using (true);
create policy "staff write categories" on categories for all using (is_staff()) with check (is_staff());
create policy "public read visible products" on products for select using ((visible and not archived) or is_staff());
create policy "staff write products" on products for insert with check (is_staff());
create policy "staff update products" on products for update using (is_staff()) with check (is_staff());
create policy "public read site docs" on site_docs for select using (true);
create policy "staff write site docs" on site_docs for insert with check (is_staff());
create policy "staff update site docs" on site_docs for update using (is_staff()) with check (is_staff());
-- customers and orders: staff only; the public never reads or writes them directly
create policy "staff read customers" on customers for select using (is_staff());
create policy "staff update customers" on customers for update using (is_staff()) with check (is_staff());
create policy "staff read orders" on orders for select using (is_staff());
-- (no insert/update policy for orders: only the service-role Edge Functions write them)

-- storage bucket for product images: public read, staff upload (images only, size checked in the bucket settings)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 12582912, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "staff upload images" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and is_staff());
create policy "staff delete images" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and is_staff());
