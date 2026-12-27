-- New AI things that the site collects by itself.
CREATE TABLE IF NOT EXISTS items (url TEXT PRIMARY KEY, kind TEXT NOT NULL, source TEXT NOT NULL, title TEXT NOT NULL, about TEXT NOT NULL DEFAULT '', maker TEXT NOT NULL DEFAULT '', extra TEXT NOT NULL DEFAULT '', score INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, seen INTEGER NOT NULL, simple TEXT);
CREATE INDEX IF NOT EXISTS items_kind ON items (kind, at);
CREATE TABLE IF NOT EXISTS runs (source TEXT PRIMARY KEY, at INTEGER NOT NULL, ok INTEGER NOT NULL, fails INTEGER NOT NULL DEFAULT 0, note TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS prices (id INTEGER PRIMARY KEY CHECK (id = 1), at INTEGER NOT NULL, data TEXT NOT NULL);
-- Only counters. Questions and answers are never stored.
CREATE TABLE IF NOT EXISTS counts (day TEXT NOT NULL, who TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, who));
-- Players. No email, no real name, no picture: only a scrambled number from Google, a name from our own word list and a country code.
CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE, country TEXT NOT NULL DEFAULT '', team TEXT, streak INTEGER NOT NULL DEFAULT 0, last_day INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, seen INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS players_team ON players (team);
CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, player TEXT NOT NULL, ends INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS best (week INTEGER NOT NULL, game TEXT NOT NULL, player TEXT NOT NULL, score INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (week, game, player));
CREATE INDEX IF NOT EXISTS best_top ON best (week, game, score);
CREATE TABLE IF NOT EXISTS teams (code TEXT PRIMARY KEY, name TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS progress (player TEXT NOT NULL, kind TEXT NOT NULL, score INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS progress_player ON progress (player, at);
-- Used rounds, so that one round counts once.
CREATE TABLE IF NOT EXISTS rounds (id TEXT PRIMARY KEY, at INTEGER NOT NULL);
-- Only sums for each country and day: visit, game, interview, cv, ask.
CREATE TABLE IF NOT EXISTS world (day INTEGER NOT NULL, country TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, country, kind));
