-- Existing V4 preproduction databases only. No real roster data is included.
CREATE TABLE IF NOT EXISTS legacy_roster(email TEXT PRIMARY KEY COLLATE NOCASE,name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 100),claimed_uid TEXT REFERENCES members(uid),claimed_at TEXT);
