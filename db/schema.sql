create table if not exists users(
  id uuid primary key default gen_random_uuid(),
  email text unique,
  password_hash text,
  diet text not null check(diet in('veg','jain','eggetarian','nonveg')),
  allergens text[] not null default '{}',
  city text not null,
  address text,
  lat float8 not null,
  lng float8 not null,
  budget int check(budget>0)
);
create table if not exists tokens(
  hash text primary key,
  user_id uuid not null references users on delete cascade,
  expires_at timestamptz not null
);
create table if not exists restaurants(
  id text primary key,
  name text not null,
  city text not null,
  cuisine text not null,
  description text,
  lat float8,
  lng float8,
  rating numeric,
  open_hours text,
  is_open boolean not null,
  price_band int
);
create table if not exists dishes(
  id text primary key,
  restaurant_id text not null references restaurants,
  name text not null,
  veg_type text not null check(veg_type in('veg','egg','nonveg')),
  jain_friendly boolean not null,
  spice_level int,
  allergens text[] not null,
  price int not null,
  prep_minutes int not null,
  rating numeric
);
create table if not exists cart_items(
  user_id uuid references users on delete cascade,
  dish_id text references dishes,
  qty int not null check(qty between 1 and 50),
  primary key(user_id,dish_id)
);
create table if not exists cart_restrictions(
  user_id uuid primary key references users on delete cascade,
  diet text check(diet is null or diet in('veg','jain','eggetarian','nonveg')),
  exclude_allergens text[] not null default '{}'
);
create table if not exists confirmations(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users,
  fingerprint text not null,
  expires_at timestamptz not null,
  used_at timestamptz
);
create table if not exists orders(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users,
  restaurant_id text not null references restaurants,
  items jsonb not null,
  total int not null,
  address text not null,
  prep_minutes int not null,
  eta_minutes int not null,
  placed_at timestamptz not null default now(),
  cancelled_at timestamptz
);
create index if not exists idx_tokens_user_id on tokens(user_id);
create index if not exists idx_restaurants_city on restaurants(city);
create index if not exists idx_dishes_restaurant_id on dishes(restaurant_id);
create index if not exists idx_orders_user_placed on orders(user_id, placed_at desc);
create index if not exists idx_confirmations_user_id on confirmations(user_id);
