-- ============================================================================
-- KARTUKREK — Isolated Supabase Schema (`kartukrek`) integrated with `sgun-core`
-- Prerequisite: Run `sgun-core/supabase/schema_core.sql` first (`public.profiles`).
-- All time calculations use GMT+7 (Asia/Jakarta).
-- ============================================================================

create schema if not exists kartukrek;

-- 1. Game Config (server-authoritative rates & pity thresholds)
create table if not exists kartukrek.game_config (
  id text primary key default 'default',
  rate_common numeric not null default 50,
  rate_uncommon numeric not null default 30,
  rate_rare numeric not null default 14,
  rate_ss numeric not null default 4.8,
  rate_ssr numeric not null default 1.2,
  pity_rare integer not null default 10,
  pity_ss integer not null default 30,
  pity_ssr integer not null default 80,
  daily_free_coins integer not null default 5,
  coin_price_idr integer not null default 500,
  updated_at timestamptz not null default now()
);

insert into kartukrek.game_config (id) values ('default') on conflict (id) do nothing;

-- 2. Card Series catalog
create table if not exists kartukrek.series (
  id text primary key,
  code text not null unique,
  name text not null,
  description text,
  total_cards integer not null default 50,
  coin_cost integer not null default 1 check (coin_cost >= 1),
  is_active boolean not null default true,
  sort_order integer not null default 1,
  created_at timestamptz not null default now()
);

alter table kartukrek.series add column if not exists coin_cost integer not null default 1 check (coin_cost >= 1);

insert into kartukrek.series (id, code, name, description, total_cards, coin_cost, is_active, sort_order)
values (
  'aegis-prime',
  'AP1',
  'Aegis Prime',
  'Seri perdana 50 unit mecha kuno peninggalan era Aegis (22 Common, 14 Uncommon, 9 Rare, 4 SS, 1 SSR).',
  50,
  1,
  true,
  1
)
on conflict (id) do nothing;

-- 3. Player Wallets (isolated currency: Koin Free & Koin Paid)
create table if not exists kartukrek.wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  free_coins integer not null default 5 check (free_coins >= 0),
  paid_coins integer not null default 0 check (paid_coins >= 0),
  pulls_since_rare integer not null default 0 check (pulls_since_rare >= 0),
  pulls_since_ss integer not null default 0 check (pulls_since_ss >= 0),
  pulls_since_ssr integer not null default 0 check (pulls_since_ssr >= 0),
  total_pulls integer not null default 0 check (total_pulls >= 0),
  last_daily_claim_date date,
  updated_at timestamptz not null default now()
);

-- 4. Player Card Collection
create table if not exists kartukrek.user_cards (
  user_id uuid not null references public.profiles(id) on delete cascade,
  series_id text not null references kartukrek.series(id),
  card_id text not null,
  tier text not null check (tier in ('common', 'uncommon', 'rare', 'ss', 'ssr')),
  quantity integer not null default 1 check (quantity >= 0),
  first_obtained_at timestamptz not null default now(),
  last_obtained_at timestamptz not null default now(),
  primary key (user_id, series_id, card_id)
);

-- 5. Grants & Row Level Security
grant usage on schema kartukrek to anon, authenticated, service_role;
grant select on kartukrek.game_config, kartukrek.series to anon, authenticated;
grant select on kartukrek.wallets, kartukrek.user_cards to authenticated;
revoke insert, update, delete on kartukrek.wallets, kartukrek.user_cards from anon, authenticated;
grant all on all tables in schema kartukrek to service_role;

alter table kartukrek.game_config enable row level security;
alter table kartukrek.series enable row level security;
alter table kartukrek.wallets enable row level security;
alter table kartukrek.user_cards enable row level security;

drop policy if exists "KartuKrek config public read" on kartukrek.game_config;
create policy "KartuKrek config public read" on kartukrek.game_config for select using (true);

drop policy if exists "KartuKrek series public read" on kartukrek.series;
create policy "KartuKrek series public read" on kartukrek.series for select using (true);

drop policy if exists "Users read own KartuKrek wallet" on kartukrek.wallets;
create policy "Users read own KartuKrek wallet" on kartukrek.wallets for select using (auth.uid() = user_id);

drop policy if exists "Users read own KartuKrek cards" on kartukrek.user_cards;
create policy "Users read own KartuKrek cards" on kartukrek.user_cards for select using (auth.uid() = user_id);

-- 6. Anti-cheat trigger blocking direct client writes
create or replace function kartukrek.guard_client_mutation()
returns trigger
language plpgsql
security definer set search_path = kartukrek, public, pg_temp
as $$
begin
  if auth.role() = 'service_role'
     or session_user in ('postgres', 'supabase_admin')
     or current_setting('kartukrek.trusted_rpc', true) = '1' then
    return new;
  end if;
  raise exception 'Direct client mutation is forbidden; use kartukrek server RPCs.';
end;
$$;

drop trigger if exists trg_kartukrek_guard_wallets on kartukrek.wallets;
create trigger trg_kartukrek_guard_wallets
  before insert or update on kartukrek.wallets
  for each row execute function kartukrek.guard_client_mutation();

drop trigger if exists trg_kartukrek_guard_cards on kartukrek.user_cards;
create trigger trg_kartukrek_guard_cards
  before insert or update on kartukrek.user_cards
  for each row execute function kartukrek.guard_client_mutation();

-- 7. RPC: Claim daily +5 Koin Free (GMT+7 reset, accumulates on login)
create or replace function kartukrek.claim_daily_coins()
returns jsonb
language plpgsql
security definer set search_path = kartukrek, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  today_wib date := (now() at time zone 'Asia/Jakarta')::date;
  w record;
  daily_amt integer := 5;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select coalesce(daily_free_coins, 5) into daily_amt
  from kartukrek.game_config where id = 'default';

  perform set_config('kartukrek.trusted_rpc', '1', true);

  select * into w from kartukrek.wallets where user_id = uid for update;
  if not found then
    insert into kartukrek.wallets (user_id, free_coins, paid_coins, last_daily_claim_date)
    values (uid, daily_amt, 0, today_wib)
    returning * into w;
    perform set_config('kartukrek.trusted_rpc', '0', true);
    return jsonb_build_object('claimed', true, 'free_coins', w.free_coins, 'paid_coins', w.paid_coins);
  end if;

  if w.last_daily_claim_date is null or w.last_daily_claim_date < today_wib then
    update kartukrek.wallets
    set free_coins = free_coins + daily_amt,
        last_daily_claim_date = today_wib,
        updated_at = now()
    where user_id = uid
    returning * into w;
    perform set_config('kartukrek.trusted_rpc', '0', true);
    return jsonb_build_object('claimed', true, 'free_coins', w.free_coins, 'paid_coins', w.paid_coins);
  end if;

  perform set_config('kartukrek.trusted_rpc', '0', true);
  return jsonb_build_object('claimed', false, 'free_coins', w.free_coins, 'paid_coins', w.paid_coins);
end;
$$;

-- 8. RPC: Pull 1 Card (server-authoritative RNG + Soft/Hard Pity 10/30/80)
create or replace function kartukrek.pull_card(target_series text default 'aegis-prime')
returns jsonb
language plpgsql
security definer set search_path = kartukrek, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  cfg record;
  w record;
  s record;
  next_free integer;
  next_paid integer;
  next_rare integer;
  next_ss integer;
  next_ssr integer;
  r numeric;
  chosen_tier text;
  hit_pity text := null;
  card_num integer;
  chosen_card_id text;
  new_qty integer;
  is_new boolean;
  today_wib date := (now() at time zone 'Asia/Jakarta')::date;
  week_start date := date_trunc('week', (now() at time zone 'Asia/Jakarta'))::date;
  ret record;
  next_streak integer;
  streak_bonus integer := 0;
  is_u_plus boolean;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into s from kartukrek.series where id = target_series and is_active = true;
  if not found then
    raise exception 'Seri kartu tidak ditemukan atau belum aktif';
  end if;

  select * into cfg from kartukrek.game_config where id = 'default';
  select * into w from kartukrek.wallets where user_id = uid for update;
  if not found then
    raise exception 'Wallet tidak ditemukan';
  end if;

  -- Spend KKCoin Free first, then KKCoin Paid (supports multi-coin series e.g. 2/3/5 KKCoin)
  if (w.free_coins + w.paid_coins) < s.coin_cost then
    raise exception 'KKCoin tidak cukup (butuh % KKCoin)', s.coin_cost;
  end if;

  if w.free_coins >= s.coin_cost then
    next_free := w.free_coins - s.coin_cost;
    next_paid := w.paid_coins;
  else
    next_free := 0;
    next_paid := w.paid_coins - (s.coin_cost - w.free_coins);
  end if;

  next_rare := w.pulls_since_rare + 1;
  next_ss := w.pulls_since_ss + 1;
  next_ssr := w.pulls_since_ssr + 1;

  if next_ssr >= cfg.pity_ssr then
    chosen_tier := 'ssr';
    hit_pity := 'ssr';
  elsif next_ss >= cfg.pity_ss then
    chosen_tier := case when random() < 0.08 then 'ssr' else 'ss' end;
    hit_pity := chosen_tier;
  elsif next_rare >= cfg.pity_rare then
    r := random() * 100;
    if r < 2 then chosen_tier := 'ssr';
    elsif r < 12 then chosen_tier := 'ss';
    else chosen_tier := 'rare';
    end if;
    hit_pity := chosen_tier;
  else
    r := random() * 100;
    if r < cfg.rate_ssr then chosen_tier := 'ssr';
    elsif r < cfg.rate_ssr + cfg.rate_ss then chosen_tier := 'ss';
    elsif r < cfg.rate_ssr + cfg.rate_ss + cfg.rate_rare then chosen_tier := 'rare';
    elsif r < cfg.rate_ssr + cfg.rate_ss + cfg.rate_rare + cfg.rate_uncommon then chosen_tier := 'uncommon';
    else chosen_tier := 'common';
    end if;
  end if;

  -- Series 1 (`aegis-prime` / `AP1`) classic order:
  -- 22 C (1..22), 14 U (23..36), 9 R (37..45), 4 SS (46..49), 1 SSR (50)
  if chosen_tier = 'ssr' then
    card_num := 50;
  elsif chosen_tier = 'ss' then
    card_num := 46 + floor(random() * 4)::integer;
  elsif chosen_tier = 'rare' then
    card_num := 37 + floor(random() * 9)::integer;
  elsif chosen_tier = 'uncommon' then
    card_num := 23 + floor(random() * 14)::integer;
  else
    card_num := 1 + floor(random() * 22)::integer;
  end if;

  chosen_card_id := lower(s.code) || '-' || lpad(card_num::text, 3, '0');

  if chosen_tier in ('rare', 'ss', 'ssr') then next_rare := 0; end if;
  if chosen_tier in ('ss', 'ssr') then next_ss := 0; end if;
  if chosen_tier = 'ssr' then next_ssr := 0; end if;

  perform set_config('kartukrek.trusted_rpc', '1', true);

  update kartukrek.wallets
  set free_coins = next_free,
      paid_coins = next_paid,
      pulls_since_rare = next_rare,
      pulls_since_ss = next_ss,
      pulls_since_ssr = next_ssr,
      total_pulls = total_pulls + 1,
      updated_at = now()
  where user_id = uid;

  insert into kartukrek.user_cards (user_id, series_id, card_id, tier, quantity)
  values (uid, target_series, chosen_card_id, chosen_tier, 1)
  on conflict (user_id, series_id, card_id) do update
    set quantity = kartukrek.user_cards.quantity + 1,
        last_obtained_at = now()
  returning quantity, (xmax = 0) into new_qty, is_new;

  -- Update retention & Play Streak 7 days atomically (server-authoritative; never client-callable)
  is_u_plus := chosen_tier in ('uncommon', 'rare', 'ss', 'ssr');
  select * into ret from kartukrek.retention where user_id = uid for update;
  if not found then
    insert into kartukrek.retention (
      user_id, streak_days, last_play_date,
      daily_date, daily_plays, daily_uncommon_hits, daily_shares,
      week_start_date, weekly_pulls
    ) values (
      uid, 1, today_wib,
      today_wib, 1, case when is_u_plus then 1 else 0 end, 0,
      week_start, 1
    ) returning * into ret;
  else
    if ret.last_play_date = today_wib then
      next_streak := ret.streak_days;
    elsif ret.last_play_date = (today_wib - 1) then
      next_streak := case when ret.streak_days >= 7 then 1 else ret.streak_days + 1 end;
      if next_streak = 3 then streak_bonus := 1;
      elsif next_streak = 7 then streak_bonus := 3;
      end if;
    else
      next_streak := 1;
    end if;

    update kartukrek.retention
    set streak_days = next_streak,
        last_play_date = today_wib,
        daily_date = today_wib,
        daily_plays = case when daily_date = today_wib then daily_plays + 1 else 1 end,
        daily_uncommon_hits = case
          when daily_date = today_wib then daily_uncommon_hits + (case when is_u_plus then 1 else 0 end)
          else (case when is_u_plus then 1 else 0 end)
        end,
        daily_shares = case when daily_date = today_wib then daily_shares else 0 end,
        daily_claimed_plays = case when daily_date = today_wib then daily_claimed_plays else false end,
        daily_claimed_uncommon = case when daily_date = today_wib then daily_claimed_uncommon else false end,
        daily_claimed_share = case when daily_date = today_wib then daily_claimed_share else false end,
        week_start_date = week_start,
        weekly_pulls = case when week_start_date = week_start then weekly_pulls + 1 else 1 end,
        weekly_reward_claimed = case when week_start_date = week_start then weekly_reward_claimed else false end,
        updated_at = now()
    where user_id = uid
    returning * into ret;
  end if;

  if streak_bonus > 0 then
    next_free := next_free + streak_bonus;
    update kartukrek.wallets
    set free_coins = next_free,
        updated_at = now()
    where user_id = uid;
  end if;

  perform set_config('kartukrek.trusted_rpc', '0', true);

  return jsonb_build_object(
    'card_id', chosen_card_id,
    'tier', chosen_tier,
    'is_new', is_new,
    'quantity', new_qty,
    'hit_pity', hit_pity,
    'free_coins', next_free,
    'paid_coins', next_paid,
    'pulls_since_rare', next_rare,
    'pulls_since_ss', next_ss,
    'pulls_since_ssr', next_ssr,
    'streak_bonus_coins', streak_bonus,
    'retention', jsonb_build_object(
      'streak_days', ret.streak_days,
      'played_today', true,
      'daily_plays', ret.daily_plays,
      'daily_uncommon_hits', ret.daily_uncommon_hits,
      'daily_shares', ret.daily_shares,
      'daily_claimed_plays', ret.daily_claimed_plays,
      'daily_claimed_uncommon', ret.daily_claimed_uncommon,
      'daily_claimed_share', ret.daily_claimed_share,
      'weekly_pulls', ret.weekly_pulls,
      'weekly_reward_claimed', ret.weekly_reward_claimed
    )
  );
end;
$$;

-- 9. RPC: Salvage duplicate cards into Koin Free (original copy is always protected)
create or replace function kartukrek.salvage_card(
  target_series text,
  target_card_id text,
  target_tier text
)
returns jsonb
language plpgsql
security definer set search_path = kartukrek, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  rec record;
  cost_qty integer;
  reward_coins integer;
  new_qty integer;
  new_free integer;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into rec
  from kartukrek.user_cards
  where user_id = uid and series_id = target_series and card_id = target_card_id
  for update;

  if not found then
    raise exception 'Kartu tidak ditemukan di koleksi';
  end if;

  -- SECURITY: Always derive cost & reward from authoritative rec.tier in DB, never client target_tier
  if rec.tier = 'common' then cost_qty := 4; reward_coins := 1;
  elsif rec.tier = 'uncommon' then cost_qty := 1; reward_coins := 1;
  elsif rec.tier = 'rare' then cost_qty := 1; reward_coins := 2;
  elsif rec.tier = 'ss' then cost_qty := 1; reward_coins := 5;
  elsif rec.tier = 'ssr' then cost_qty := 1; reward_coins := 10;
  else raise exception 'Tier tidak valid';
  end if;

  if rec.quantity < (cost_qty + 1) then
    raise exception 'Duplikat tidak cukup (1 kartu asli wajib tersimpan)';
  end if;

  perform set_config('kartukrek.trusted_rpc', '1', true);

  update kartukrek.user_cards
  set quantity = quantity - cost_qty
  where user_id = uid and series_id = target_series and card_id = target_card_id
  returning quantity into new_qty;

  update kartukrek.wallets
  set free_coins = free_coins + reward_coins,
      updated_at = now()
  where user_id = uid
  returning free_coins into new_free;

  perform set_config('kartukrek.trusted_rpc', '0', true);

  return jsonb_build_object(
    'new_quantity', new_qty,
    'free_coins', new_free,
    'coins_earned', reward_coins
  );
end;
$$;

-- 10. Service-role-only helper for sgun-core saweria-webhook (`KKCoin:<username>`)
create or replace function kartukrek.credit_paid_coins(
  p_user_id uuid,
  p_amount integer
)
returns void
language plpgsql
security definer set search_path = kartukrek, public, pg_temp
as $$
begin
  if auth.role() is distinct from 'service_role' then
    raise exception 'Forbidden';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Invalid coin amount';
  end if;

  perform set_config('kartukrek.trusted_rpc', '1', true);
  insert into kartukrek.wallets (user_id, free_coins, paid_coins)
  values (p_user_id, 0, p_amount)
  on conflict (user_id) do update
    set paid_coins = kartukrek.wallets.paid_coins + p_amount,
        updated_at = now();
  perform set_config('kartukrek.trusted_rpc', '0', true);
end;
$$;

revoke all on function kartukrek.claim_daily_coins() from public, anon;

-- 11. Album Milestone Claims (10 / 25 / 40 / 50 unique cards -> bonus KKCoin Free)
create table if not exists kartukrek.milestone_claims (
  user_id uuid not null references public.profiles(id) on delete cascade,
  series_id text not null references kartukrek.series(id),
  target_count integer not null check (target_count in (10, 25, 40, 50)),
  claimed_at timestamptz not null default now(),
  primary key (user_id, series_id, target_count)
);

grant select on kartukrek.milestone_claims to authenticated;
revoke insert, update, delete on kartukrek.milestone_claims from anon, authenticated;
alter table kartukrek.milestone_claims enable row level security;

drop policy if exists "Users read own KartuKrek milestones" on kartukrek.milestone_claims;
create policy "Users read own KartuKrek milestones" on kartukrek.milestone_claims for select using (auth.uid() = user_id);

drop trigger if exists trg_kartukrek_guard_milestones on kartukrek.milestone_claims;
create trigger trg_kartukrek_guard_milestones
  before insert or update on kartukrek.milestone_claims
  for each row execute function kartukrek.guard_client_mutation();

create or replace function kartukrek.claim_milestone(
  target_series text,
  target_count integer
)
returns jsonb
language plpgsql
security definer set search_path = kartukrek, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  unique_cnt integer;
  reward integer;
  new_free integer;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  if target_count = 10 then reward := 2;
  elsif target_count = 25 then reward := 5;
  elsif target_count = 40 then reward := 10;
  elsif target_count = 50 then reward := 20;
  else raise exception 'Milestone tidak valid';
  end if;

  select count(*)::integer into unique_cnt
  from kartukrek.user_cards
  where user_id = uid and series_id = target_series and quantity > 0;

  if unique_cnt < target_count then
    raise exception 'Koleksi unik belum mencapai % kartu', target_count;
  end if;

  perform set_config('kartukrek.trusted_rpc', '1', true);

  insert into kartukrek.milestone_claims (user_id, series_id, target_count)
  values (uid, target_series, target_count);

  update kartukrek.wallets
  set free_coins = free_coins + reward,
      updated_at = now()
  where user_id = uid
  returning free_coins into new_free;

  perform set_config('kartukrek.trusted_rpc', '0', true);

  return jsonb_build_object(
    'target_count', target_count,
    'reward_coins', reward,
    'free_coins', new_free
  );
end;
$$;

revoke all on function kartukrek.claim_milestone(text, integer) from public, anon;

-- 12. Public Collector Leaderboard (top 20 per series; tie-breaker matches CAPIT: earliest MAX first_obtained_at)
create or replace function kartukrek.get_leaderboard(target_series text default 'aegis-prime')
returns table (
  username text,
  unique_cards integer,
  total_pulls integer,
  ssr_count integer
)
language sql
security definer set search_path = kartukrek, public, pg_temp
as $$
  select
    p.username,
    count(uc.card_id) filter (where uc.quantity > 0)::integer as unique_cards,
    coalesce(w.total_pulls, 0)::integer as total_pulls,
    count(uc.card_id) filter (where uc.quantity > 0 and uc.tier = 'ssr')::integer as ssr_count
  from kartukrek.user_cards uc
  join public.profiles p on p.id = uc.user_id
  left join kartukrek.wallets w on w.user_id = uc.user_id
  where uc.series_id = target_series
    and p.username is not null
  group by p.id, p.username, w.total_pulls
  order by
    unique_cards desc,
    ssr_count desc,
    max(uc.first_obtained_at) filter (where uc.quantity > 0) asc nulls last,
    total_pulls asc
  limit 20;
$$;

grant execute on function kartukrek.get_leaderboard(text) to anon, authenticated;

-- 13. Retention & Missions (Play Streak 7 days, 3 Daily Missions, Weekly Target — GMT+7 WIB)
create table if not exists kartukrek.retention (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  streak_days integer not null default 0 check (streak_days >= 0),
  last_play_date date,
  daily_date date,
  daily_plays integer not null default 0 check (daily_plays >= 0),
  daily_uncommon_hits integer not null default 0 check (daily_uncommon_hits >= 0),
  daily_shares integer not null default 0 check (daily_shares >= 0),
  daily_claimed_plays boolean not null default false,
  daily_claimed_uncommon boolean not null default false,
  daily_claimed_share boolean not null default false,
  week_start_date date,
  weekly_pulls integer not null default 0 check (weekly_pulls >= 0),
  weekly_reward_claimed boolean not null default false,
  updated_at timestamptz not null default now()
);

grant select on kartukrek.retention to authenticated;
revoke insert, update, delete on kartukrek.retention from anon, authenticated;
alter table kartukrek.retention enable row level security;

drop policy if exists "Users read own KartuKrek retention" on kartukrek.retention;
create policy "Users read own KartuKrek retention" on kartukrek.retention for select using (auth.uid() = user_id);

drop trigger if exists trg_kartukrek_guard_retention on kartukrek.retention;
create trigger trg_kartukrek_guard_retention
  before insert or update on kartukrek.retention
  for each row execute function kartukrek.guard_client_mutation();

create or replace function kartukrek.get_retention_state()
returns jsonb
language plpgsql
security definer set search_path = kartukrek, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  today_wib date := (now() at time zone 'Asia/Jakarta')::date;
  week_start date := date_trunc('week', (now() at time zone 'Asia/Jakarta'))::date;
  r record;
  eff_streak integer := 0;
  same_day boolean := false;
  same_week boolean := false;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into r from kartukrek.retention where user_id = uid;
  if not found then
    return jsonb_build_object(
      'streak_days', 0, 'played_today', false,
      'daily_plays', 0, 'daily_uncommon_hits', 0, 'daily_shares', 0,
      'daily_claimed_plays', false, 'daily_claimed_uncommon', false, 'daily_claimed_share', false,
      'weekly_pulls', 0, 'weekly_reward_claimed', false
    );
  end if;

  same_day := (r.daily_date = today_wib);
  same_week := (r.week_start_date = week_start);
  if r.last_play_date = today_wib or r.last_play_date = (today_wib - 1) then
    eff_streak := r.streak_days;
  else
    eff_streak := 0;
  end if;

  return jsonb_build_object(
    'streak_days', eff_streak,
    'played_today', (r.last_play_date = today_wib),
    'daily_plays', case when same_day then r.daily_plays else 0 end,
    'daily_uncommon_hits', case when same_day then r.daily_uncommon_hits else 0 end,
    'daily_shares', case when same_day then r.daily_shares else 0 end,
    'daily_claimed_plays', case when same_day then r.daily_claimed_plays else false end,
    'daily_claimed_uncommon', case when same_day then r.daily_claimed_uncommon else false end,
    'daily_claimed_share', case when same_day then r.daily_claimed_share else false end,
    'weekly_pulls', case when same_week then r.weekly_pulls else 0 end,
    'weekly_reward_claimed', case when same_week then r.weekly_reward_claimed else false end
  );
end;
$$;

create or replace function kartukrek.record_share_event()
returns jsonb
language plpgsql
security definer set search_path = kartukrek, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  today_wib date := (now() at time zone 'Asia/Jakarta')::date;
  new_shares integer;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  perform set_config('kartukrek.trusted_rpc', '1', true);

  insert into kartukrek.retention (user_id, daily_date, daily_shares)
  values (uid, today_wib, 1)
  on conflict (user_id) do update
    set daily_date = today_wib,
        daily_shares = case when kartukrek.retention.daily_date = today_wib then kartukrek.retention.daily_shares + 1 else 1 end,
        daily_claimed_plays = case when kartukrek.retention.daily_date = today_wib then kartukrek.retention.daily_claimed_plays else false end,
        daily_claimed_uncommon = case when kartukrek.retention.daily_date = today_wib then kartukrek.retention.daily_claimed_uncommon else false end,
        daily_claimed_share = case when kartukrek.retention.daily_date = today_wib then kartukrek.retention.daily_claimed_share else false end,
        updated_at = now()
  returning daily_shares into new_shares;

  perform set_config('kartukrek.trusted_rpc', '0', true);
  return jsonb_build_object('daily_shares', new_shares);
end;
$$;

create or replace function kartukrek.claim_daily_mission(mission_key text)
returns jsonb
language plpgsql
security definer set search_path = kartukrek, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  today_wib date := (now() at time zone 'Asia/Jakarta')::date;
  r record;
  reward integer := 1;
  new_free integer;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into r from kartukrek.retention where user_id = uid for update;
  if not found or r.daily_date <> today_wib then
    raise exception 'Misi belum selesai hari ini';
  end if;

  perform set_config('kartukrek.trusted_rpc', '1', true);

  if mission_key = 'plays' then
    if r.daily_plays < 3 or r.daily_claimed_plays then raise exception 'Misi tidak dapat diklaim'; end if;
    update kartukrek.retention set daily_claimed_plays = true, updated_at = now() where user_id = uid;
  elsif mission_key = 'uncommon' then
    if r.daily_uncommon_hits < 1 or r.daily_claimed_uncommon then raise exception 'Misi tidak dapat diklaim'; end if;
    update kartukrek.retention set daily_claimed_uncommon = true, updated_at = now() where user_id = uid;
  elsif mission_key = 'share' then
    if r.daily_shares < 1 or r.daily_claimed_share then raise exception 'Misi tidak dapat diklaim'; end if;
    update kartukrek.retention set daily_claimed_share = true, updated_at = now() where user_id = uid;
  else
    raise exception 'Misi tidak valid';
  end if;

  update kartukrek.wallets
  set free_coins = free_coins + reward,
      updated_at = now()
  where user_id = uid
  returning free_coins into new_free;

  perform set_config('kartukrek.trusted_rpc', '0', true);
  return jsonb_build_object('reward_coins', reward, 'free_coins', new_free);
end;
$$;

create or replace function kartukrek.claim_weekly_mission()
returns jsonb
language plpgsql
security definer set search_path = kartukrek, public, pg_temp
as $$
declare
  uid uuid := auth.uid();
  week_start date := date_trunc('week', (now() at time zone 'Asia/Jakarta'))::date;
  r record;
  reward integer := 3;
  new_free integer;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select * into r from kartukrek.retention where user_id = uid for update;
  if not found or r.week_start_date <> week_start or r.weekly_pulls < 5 or r.weekly_reward_claimed then
    raise exception 'Target mingguan belum dapat diklaim';
  end if;

  perform set_config('kartukrek.trusted_rpc', '1', true);

  update kartukrek.retention set weekly_reward_claimed = true, updated_at = now() where user_id = uid;
  update kartukrek.wallets
  set free_coins = free_coins + reward,
      updated_at = now()
  where user_id = uid
  returning free_coins into new_free;

  perform set_config('kartukrek.trusted_rpc', '0', true);
  return jsonb_build_object('reward_coins', reward, 'free_coins', new_free);
end;
$$;

-- SECURITY: Drop client-callable retention RPC (now handled atomically inside pull_card)
drop function if exists kartukrek.record_play_retention(text);

revoke all on function kartukrek.get_retention_state() from public, anon;
revoke all on function kartukrek.record_share_event() from public, anon;
revoke all on function kartukrek.claim_daily_mission(text) from public, anon;
revoke all on function kartukrek.claim_weekly_mission() from public, anon;
revoke all on function kartukrek.claim_milestone(text, integer) from public, anon;
revoke all on function kartukrek.pull_card(text) from public, anon;
revoke all on function kartukrek.salvage_card(text, text, text) from public, anon;
revoke all on function kartukrek.credit_paid_coins(uuid, integer) from public, anon, authenticated;

grant execute on function kartukrek.claim_daily_coins() to authenticated;
grant execute on function kartukrek.pull_card(text) to authenticated;
grant execute on function kartukrek.salvage_card(text, text, text) to authenticated;
grant execute on function kartukrek.claim_milestone(text, integer) to authenticated;
grant execute on function kartukrek.get_retention_state() to authenticated;
grant execute on function kartukrek.record_share_event() to authenticated;
grant execute on function kartukrek.claim_daily_mission(text) to authenticated;
grant execute on function kartukrek.claim_weekly_mission() to authenticated;
grant execute on function kartukrek.credit_paid_coins(uuid, integer) to service_role;
