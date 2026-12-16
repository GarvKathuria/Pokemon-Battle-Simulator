-- ════════════════════════════════════════════════════════════════════
--  One-time fix — run in Supabase → SQL Editor AFTER the new site version is live.
--  Safe to run more than once.
-- ════════════════════════════════════════════════════════════════════

-- 1. Security: remove stored password hashes (weak hash in a publicly writable table)
alter table players drop column if exists pass_hash;

-- 2. Hall of Fame: allow reading the leaderboard, but never emails
drop policy if exists "read_leaderboard" on players;
create policy "read_leaderboard" on players for select using (true);
revoke select on players from anon, authenticated;
grant select (id, username, wins, losses, coins, avatar, score, action, ts) on players to anon, authenticated;

-- 3. Make sure the game can still write (re-create insert policies if missing)
drop policy if exists "insert_players"  on players;
drop policy if exists "insert_battles"  on battles;
drop policy if exists "insert_sessions" on sessions;
create policy "insert_players"  on players  for insert with check (true);
create policy "insert_battles"  on battles  for insert with check (true);
create policy "insert_sessions" on sessions for insert with check (true);
grant insert on players, battles, sessions to anon, authenticated;

-- 4. Daily stats in India time (UTC dates put 00:00–05:30 IST on the previous day)
create or replace view daily_active_users with (security_invoker = on) as
  select (ts at time zone 'Asia/Kolkata')::date as day, count(distinct username) as users
  from sessions group by 1 order by 1 desc;

create or replace view registrations_per_day with (security_invoker = on) as
  select (ts at time zone 'Asia/Kolkata')::date as day, count(*) as new_users
  from players where action = 'register' group by 1 order by 1 desc;

-- 5. Quick "what happened today" view
create or replace view today_activity with (security_invoker = on) as
  select
    (select count(distinct username) from sessions
       where (ts at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date) as players_today,
    (select count(*) from battles
       where (ts at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date) as battles_today,
    (select count(*) from players
       where action = 'register'
         and (ts at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date) as signups_today,
    (select max(ts) at time zone 'Asia/Kolkata' from sessions) as last_activity_ist;
