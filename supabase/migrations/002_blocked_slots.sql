-- ─── BLOCKED SLOTS (admin can manually block any slot) ──────────────────────
create table public.blocked_slots (
  id             uuid primary key default uuid_generate_v4(),
  slot_date      date not null,
  slot_time      text not null,
  duration_hours integer not null default 1,
  reason         text,
  created_by     uuid references auth.users(id),
  created_at     timestamptz default now()
);

alter table public.blocked_slots enable row level security;

-- Anyone (including unauthenticated) can read blocked slots for availability checks
create policy "Anyone can view blocked slots"
  on public.blocked_slots for select using (true);

-- Only service role (Netlify functions) can insert / delete — no direct client writes

-- ─── Update booked_slots view to include blocked slots ────────────────────────
create or replace view public.booked_slots as
  select slot_date, slot_time, duration_hours
  from public.bookings
  where status in ('confirmed', 'pending')
  union all
  select slot_date, slot_time, duration_hours
  from public.blocked_slots;
