-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ─── PROFILES ────────────────────────────────────────────────────────────────
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  phone       text,
  created_at  timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

-- ─── BOOKINGS ────────────────────────────────────────────────────────────────
create table public.bookings (
  id                  uuid primary key default uuid_generate_v4(),
  user_id             uuid references auth.users(id) on delete set null,
  guest_name          text,
  guest_phone         text,
  guest_email         text,
  slot_date           date not null,
  slot_time           text not null,          -- e.g. "06:00"
  duration_hours      integer not null default 1,
  amount              integer not null,        -- amount in paise (INR * 100)
  status              text not null default 'pending'
                        check (status in ('pending','confirmed','cancelled','refunded')),
  cashfree_order_id   text,
  cashfree_payment_id text,
  cashfree_refund_id  text,
  refund_amount       integer default 0,
  cancellation_reason text,
  cancelled_at        timestamptz,
  created_at          timestamptz default now()
);

alter table public.bookings enable row level security;

-- Users see their own bookings; guests see by matching email
create policy "Users can view own bookings"
  on public.bookings for select
  using (auth.uid() = user_id);

create policy "Users can insert bookings"
  on public.bookings for insert
  with check (auth.uid() = user_id or user_id is null);

-- Service role (Netlify functions) can do anything via service role key

-- ─── FUNCTION: auto-create profile on signup ─────────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'phone'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─── VIEW: available slots ────────────────────────────────────────────────────
-- Helper view used by the booking form to check availability
create or replace view public.booked_slots as
  select slot_date, slot_time, duration_hours
  from public.bookings
  where status in ('confirmed', 'pending');
