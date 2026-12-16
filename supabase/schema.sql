-- Supabase schema for Pokémon Battle Arena.
-- Run once in the Supabase SQL editor.

-- Players table: tracks every registration and login
CREATE TABLE players (
  id          bigserial PRIMARY KEY,
  username    text NOT NULL,
  email       text,
  action      text,          -- 'register' | 'login' | 'guest'
  avatar      text,          -- emoji or '[built]'
  wins        int DEFAULT 0,
  losses      int DEFAULT 0,
  coins       int DEFAULT 500,
  score       int DEFAULT 0,
  ts          timestamptz DEFAULT now()
);
-- Battles table: tracks every battle result
CREATE TABLE battles (
  id             bigserial PRIMARY KEY,
  username       text,
  winner         text,        -- username of winner
  player_pokemon text,
  enemy_pokemon  text,
  turns          int,
  ts             timestamptz DEFAULT now()
);
-- Sessions table: tracks logins for DAU stats
CREATE TABLE sessions (
  id         bigserial PRIMARY KEY,
  username   text,
  action     text,            -- 'login' | 'register' | 'guest_start'
  ts         timestamptz DEFAULT now()
);
-- Enable Row Level Security
ALTER TABLE players  ENABLE ROW LEVEL SECURITY;
ALTER TABLE battles  ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
-- Allow anonymous inserts (the game writes, only you read via dashboard)
CREATE POLICY "insert_players"  ON players  FOR INSERT WITH CHECK (true);
CREATE POLICY "insert_battles"  ON battles  FOR INSERT WITH CHECK (true);
CREATE POLICY "insert_sessions" ON sessions FOR INSERT WITH CHECK (true);
-- Useful views for your dashboard:
CREATE VIEW daily_active_users AS
  SELECT DATE(ts) as day, COUNT(DISTINCT username) as users FROM sessions GROUP BY day ORDER BY day DESC;
CREATE VIEW top_players AS
  SELECT username, MAX(wins) as wins, MAX(losses) as losses,
         ROUND(MAX(wins)::numeric/NULLIF(MAX(wins)+MAX(losses),0)*100,1) as win_rate
  FROM players WHERE action IN ('register','login') GROUP BY username ORDER BY wins DESC LIMIT 50;
CREATE VIEW registrations_per_day AS
  SELECT DATE(ts) as day, COUNT(*) as new_users FROM players WHERE action='register' GROUP BY day ORDER BY day DESC;

-- After creating the tables, also run supabase/fix-2026-12.sql (leaderboard read access, IST views).
