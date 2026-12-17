-- ============================================================================
-- PostgreSQL Production Schema for Yalla Shoot Live (YS Live)
-- Strictly NO News tables and NO Private Messaging (DMs) tables by design.
-- ============================================================================

CREATE TABLE IF NOT EXISTS leagues (
  id SERIAL PRIMARY KEY,
  external_api_id INTEGER UNIQUE NOT NULL,
  slug VARCHAR(64) UNIQUE NOT NULL,
  name_en VARCHAR(120) NOT NULL,
  name_ar VARCHAR(120) NOT NULL,
  country_ar VARCHAR(80) NOT NULL,
  region VARCHAR(16) NOT NULL CHECK (region IN ('arab', 'global')),
  importance INTEGER DEFAULT 50,
  logo_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS teams (
  id SERIAL PRIMARY KEY,
  external_api_id INTEGER UNIQUE NOT NULL,
  name_en VARCHAR(120) NOT NULL,
  name_ar VARCHAR(120) NOT NULL,
  abbr_ar VARCHAR(12),
  primary_color VARCHAR(16),
  secondary_color VARCHAR(16),
  logo_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS players (
  id SERIAL PRIMARY KEY,
  external_api_id INTEGER UNIQUE NOT NULL,
  name_en VARCHAR(120) NOT NULL,
  name_ar VARCHAR(120) NOT NULL,
  nationality_ar VARCHAR(60),
  photo_url TEXT
);

CREATE TABLE IF NOT EXISTS fixtures (
  id SERIAL PRIMARY KEY,
  external_api_id INTEGER UNIQUE NOT NULL,
  league_id INTEGER REFERENCES leagues(id) ON DELETE CASCADE,
  home_team_id INTEGER REFERENCES teams(id),
  away_team_id INTEGER REFERENCES teams(id),
  kickoff_utc TIMESTAMPTZ NOT NULL,
  status_short VARCHAR(10) NOT NULL DEFAULT 'NS',
  elapsed_minute INTEGER DEFAULT 0,
  home_score INTEGER,
  away_score INTEGER,
  home_red_cards INTEGER DEFAULT 0,
  away_red_cards INTEGER DEFAULT 0,
  round_ar VARCHAR(120),
  stadium_ar VARCHAR(140),
  tv_channel_ar VARCHAR(120),
  commentator_ar VARCHAR(80),
  lineup_confirmed BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fixtures_kickoff ON fixtures (kickoff_utc);
CREATE INDEX IF NOT EXISTS idx_fixtures_status ON fixtures (status_short);

CREATE TABLE IF NOT EXISTS fixture_lineups (
  id SERIAL PRIMARY KEY,
  fixture_id INTEGER REFERENCES fixtures(id) ON DELETE CASCADE,
  team_id INTEGER REFERENCES teams(id),
  formation VARCHAR(20),
  coach_name_ar VARCHAR(100),
  starters_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  bench_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  absences_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (fixture_id, team_id)
);

CREATE TABLE IF NOT EXISTS fixture_events (
  id SERIAL PRIMARY KEY,
  fixture_id INTEGER REFERENCES fixtures(id) ON DELETE CASCADE,
  team_id INTEGER REFERENCES teams(id),
  minute INTEGER NOT NULL,
  event_type VARCHAR(24) NOT NULL,
  player_name_ar VARCHAR(120) NOT NULL,
  detail_ar VARCHAR(180)
);

CREATE TABLE IF NOT EXISTS youtube_channels_whitelist (
  id SERIAL PRIMARY KEY,
  channel_id VARCHAR(64) UNIQUE NOT NULL,
  channel_name VARCHAR(120) NOT NULL,
  region_label VARCHAR(120),
  active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS youtube_highlights (
  id SERIAL PRIMARY KEY,
  video_id VARCHAR(32) UNIQUE NOT NULL,
  fixture_id INTEGER REFERENCES fixtures(id) ON DELETE SET NULL,
  channel_id VARCHAR(64) REFERENCES youtube_channels_whitelist(channel_id),
  title TEXT NOT NULL,
  embeddable BOOLEAN DEFAULT TRUE,
  published_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(40) UNIQUE NOT NULL,
  display_name VARCHAR(80) NOT NULL,
  favorite_club VARCHAR(80),
  badge VARCHAR(50) DEFAULT 'مشجع نشط',
  points INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Public Community Posts & Replies ONLY (No private_messages table exists)
CREATE TABLE IF NOT EXISTS community_posts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  tag VARCHAR(50) NOT NULL,
  body TEXT NOT NULL,
  lineup_attachment JSONB,
  likes_count INTEGER DEFAULT 0,
  reports_count INTEGER DEFAULT 0,
  hidden_by_moderation BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS match_comments (
  id SERIAL PRIMARY KEY,
  fixture_id INTEGER REFERENCES fixtures(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  reports_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS match_predictions (
  id SERIAL PRIMARY KEY,
  fixture_id INTEGER REFERENCES fixtures(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  predicted_home INTEGER NOT NULL,
  predicted_away INTEGER NOT NULL,
  points_awarded INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (fixture_id, user_id)
);
