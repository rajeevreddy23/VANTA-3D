/** Plain Postgres. Runs unchanged on the local embedded database and on Supabase. */
export const SCHEMA = `
create table if not exists users (
  id uuid primary key default gen_random_uuid(), email text unique not null, name text not null, phone text not null default '',
  password_hash text, role text not null default 'customer' check (role in ('customer','barber','admin')),
  points int not null default 0, favourite_barber text, created_at timestamptz not null default now());
create table if not exists sessions (
  token_hash text primary key, user_id uuid not null references users(id) on delete cascade, expires_at timestamptz not null);
create table if not exists barbers (
  id text primary key, name text not null, title text not null, specialties text[] not null default '{}', years int not null default 0,
  bio text not null default '', look text not null default 'mid-fade', colour text not null default 'espresso', beard text not null default 'stubble',
  photo text, portfolio text[] not null default '{}', user_id uuid references users(id) on delete set null, active boolean not null default true, sort int not null default 0);
create table if not exists services (
  id text primary key, name text not null, line text not null default '', description text not null default '', includes text[] not null default '{}',
  minutes int not null check (minutes between 15 and 480), price_cents int not null check (price_cents >= 0), image text not null, active boolean not null default true, sort int not null default 0);
create table if not exists hours (
  barber_id text not null references barbers(id) on delete cascade, weekday int not null check (weekday between 0 and 6),
  start_min int not null, end_min int not null check (end_min > start_min), primary key (barber_id, weekday));
create table if not exists time_off (
  id uuid primary key default gen_random_uuid(), barber_id text not null references barbers(id) on delete cascade, day date not null, reason text not null default '', unique (barber_id, day));
create table if not exists offers (
  code text primary key, title text not null, description text not null default '', percent int not null check (percent between 1 and 100),
  min_points int not null default 0, active boolean not null default true, expires_on date);
create table if not exists bookings (
  id uuid primary key default gen_random_uuid(), ref text unique not null, manage_token text not null, user_id uuid references users(id) on delete set null,
  barber_id text not null references barbers(id), service_id text not null references services(id), day date not null, start_min int not null, minutes int not null,
  name text not null, email text not null, phone text not null, notes text not null default '', style_slug text,
  status text not null default 'confirmed' check (status in ('confirmed','completed','cancelled','no-show')),
  price_cents int not null, offer_code text, created_at timestamptz not null default now());
create index if not exists bookings_day on bookings (barber_id, day);
create index if not exists bookings_email on bookings (lower(email));
-- One row per 15 minutes a barber is occupied. The primary key is what makes double booking impossible.
create table if not exists booking_slots (
  barber_id text not null references barbers(id) on delete cascade, day date not null, slot int not null,
  booking_id uuid not null references bookings(id) on delete cascade, primary key (barber_id, day, slot));
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(), barber_id text not null references barbers(id) on delete cascade, booking_id uuid unique references bookings(id) on delete set null,
  user_id uuid references users(id) on delete set null, name text not null, rating int not null check (rating between 1 and 5), body text not null default '',
  approved boolean not null default false, demo boolean not null default false, created_at timestamptz not null default now());
create table if not exists saved_styles (user_id uuid not null references users(id) on delete cascade, slug text not null, created_at timestamptz not null default now(), primary key (user_id, slug));
create table if not exists files (
  id uuid primary key default gen_random_uuid(), user_id uuid references users(id) on delete cascade, mime text not null, data bytea not null,
  is_public boolean not null default false, created_at timestamptz not null default now());
create table if not exists previews (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references users(id) on delete cascade, slug text not null, colour text not null, beard text not null,
  length real not null default 1, file_id uuid references files(id) on delete set null, created_at timestamptz not null default now());
create table if not exists products (
  id text primary key, name text not null, category text not null, line text not null default '', description text not null default '', how text not null default '',
  size text not null default '', form text not null default 'jar', tint text not null default '#1a1a1c', price_cents int not null check (price_cents >= 0),
  stock int not null default 0 check (stock >= 0), active boolean not null default true, sort int not null default 0);
alter table products add column if not exists image text;
create table if not exists wishlist (user_id uuid not null references users(id) on delete cascade, product_id text not null references products(id) on delete cascade, primary key (user_id, product_id));
create table if not exists orders (
  id uuid primary key default gen_random_uuid(), ref text unique not null, user_id uuid references users(id) on delete set null, email text not null, name text not null,
  address jsonb not null default '{}', status text not null default 'awaiting payment' check (status in ('awaiting payment','paid','sent','cancelled')),
  subtotal_cents int not null, shipping_cents int not null, total_cents int not null, stripe_session text unique, view_token text not null, created_at timestamptz not null default now());
create table if not exists order_items (
  order_id uuid not null references orders(id) on delete cascade, product_id text not null references products(id), name text not null, price_cents int not null, qty int not null check (qty > 0), primary key (order_id, product_id));
create table if not exists gallery (
  id uuid primary key default gen_random_uuid(), title text not null, category text not null, image text not null, before_image text, style_slug text, tall boolean not null default false,
  kind text not null default 'photo' check (kind in ('photo','compare','motion')), sort int not null default 0, created_at timestamptz not null default now());
create table if not exists subscribers (email text primary key, created_at timestamptz not null default now());
create table if not exists attempts (key text not null, at timestamptz not null default now());
create index if not exists attempts_key on attempts (key, at);
`;
