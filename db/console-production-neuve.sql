CREATE TABLE members(uid TEXT PRIMARY KEY,email TEXT NOT NULL UNIQUE,name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 100),role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('member','instructor','staff','admin2','president','admin')),state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','active','suspended')),created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
CREATE TABLE legacy_roster(email TEXT PRIMARY KEY COLLATE NOCASE,name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 100),claimed_uid TEXT REFERENCES members(uid),claimed_at TEXT);
CREATE TABLE sessions(hash TEXT PRIMARY KEY,uid TEXT NOT NULL REFERENCES members(uid) ON DELETE CASCADE,expires INTEGER NOT NULL);
CREATE INDEX sessions_uid ON sessions(uid);
CREATE TABLE rate_limits(key TEXT PRIMARY KEY,bucket INTEGER NOT NULL,count INTEGER NOT NULL);
CREATE TABLE aircraft(reg TEXT PRIMARY KEY,model TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'unknown' CHECK(status IN ('unknown','clear','unavailable')),note TEXT NOT NULL DEFAULT '',updated_at TEXT,updated_by TEXT REFERENCES members(uid));
CREATE TABLE tank(id INTEGER PRIMARY KEY CHECK(id=1),stock_ml INTEGER CHECK(stock_ml IS NULL OR stock_ml>=0),updated_at TEXT);
CREATE TABLE fuel(id TEXT PRIMARY KEY,kind TEXT NOT NULL CHECK(kind IN ('flight','purchase','delivery','adjustment')),reg TEXT NOT NULL DEFAULT '',delta_ml INTEGER NOT NULL CHECK(delta_ml<>0 AND abs(delta_ml)<=100000000),buyer TEXT NOT NULL DEFAULT '',price_cents INTEGER CHECK(price_cents IS NULL OR price_cents>=0),payment TEXT NOT NULL DEFAULT 'na' CHECK(payment IN ('na','pending','settled')),note TEXT NOT NULL DEFAULT '',actor TEXT NOT NULL REFERENCES members(uid),created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),CHECK((kind IN ('flight','purchase') AND delta_ml<0) OR (kind='delivery' AND delta_ml>0) OR kind='adjustment'),CHECK(kind<>'purchase' OR (length(buyer)>0 AND price_cents IS NOT NULL AND payment<>'na')),CHECK(kind<>'adjustment' OR length(note)>0));
CREATE INDEX fuel_time ON fuel(created_at DESC);
CREATE TRIGGER fuel_validate BEFORE INSERT ON fuel BEGIN
 SELECT CASE WHEN (SELECT stock_ml FROM tank WHERE id=1) IS NULL AND NEW.kind<>'adjustment' THEN RAISE(ABORT,'stock_uninitialized') END;
 SELECT CASE WHEN coalesce((SELECT stock_ml FROM tank WHERE id=1),0)+NEW.delta_ml<0 THEN RAISE(ABORT,'stock_insufficient') END;
 SELECT CASE WHEN NEW.kind='flight' AND NOT EXISTS(SELECT 1 FROM aircraft WHERE reg=NEW.reg) THEN RAISE(ABORT,'aircraft_unknown') END;
END;
CREATE TRIGGER fuel_apply AFTER INSERT ON fuel BEGIN UPDATE tank SET stock_ml=coalesce(stock_ml,0)+NEW.delta_ml,updated_at=NEW.created_at WHERE id=1; END;
CREATE TRIGGER fuel_no_delete BEFORE DELETE ON fuel BEGIN SELECT RAISE(ABORT,'ledger_immutable'); END;
CREATE TRIGGER fuel_no_change BEFORE UPDATE ON fuel WHEN NEW.id<>OLD.id OR NEW.kind<>OLD.kind OR NEW.reg<>OLD.reg OR NEW.delta_ml<>OLD.delta_ml OR NEW.buyer<>OLD.buyer OR NEW.price_cents IS NOT OLD.price_cents OR NEW.note<>OLD.note OR NEW.actor<>OLD.actor OR NEW.created_at<>OLD.created_at OR OLD.kind<>'purchase' OR OLD.payment<>'pending' OR NEW.payment<>'settled' BEGIN SELECT RAISE(ABORT,'ledger_immutable'); END;
CREATE TABLE posts(id TEXT PRIMARY KEY,title TEXT NOT NULL,body TEXT NOT NULL,visibility TEXT NOT NULL CHECK(visibility IN ('members','public')),event_at TEXT,event_place TEXT NOT NULL DEFAULT '',photo TEXT,photo_mime TEXT CHECK(photo_mime IN ('image/jpeg','image/png','image/webp')),author TEXT NOT NULL REFERENCES members(uid),created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),hidden INTEGER NOT NULL DEFAULT 0 CHECK(hidden IN (0,1)));
CREATE INDEX posts_time ON posts(created_at DESC);
CREATE TABLE likes(post_id TEXT NOT NULL REFERENCES posts(id),uid TEXT NOT NULL REFERENCES members(uid),PRIMARY KEY(post_id,uid));
CREATE TABLE comments(id TEXT PRIMARY KEY,post_id TEXT NOT NULL REFERENCES posts(id),uid TEXT NOT NULL REFERENCES members(uid),body TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),hidden INTEGER NOT NULL DEFAULT 0 CHECK(hidden IN (0,1)));
CREATE INDEX comments_post ON comments(post_id,created_at);
CREATE TABLE documents(id TEXT PRIMARY KEY,title TEXT NOT NULL,category TEXT NOT NULL,content TEXT NOT NULL,author TEXT NOT NULL REFERENCES members(uid),created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),hidden INTEGER NOT NULL DEFAULT 0 CHECK(hidden IN (0,1)));
CREATE TABLE audit(id INTEGER PRIMARY KEY AUTOINCREMENT,actor TEXT NOT NULL REFERENCES members(uid),action TEXT NOT NULL,target TEXT NOT NULL,detail TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
CREATE TABLE settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE TRIGGER protect_last_admin BEFORE UPDATE ON members WHEN OLD.role='admin' AND OLD.state='active' AND (NEW.role<>'admin' OR NEW.state<>'active') AND (SELECT count(*) FROM members WHERE role='admin' AND state='active')<=1 BEGIN SELECT RAISE(ABORT,'last_admin'); END;
INSERT INTO aircraft(reg,model) VALUES('F-GHKE','Cessna 152'),('F-GSZA','Socata TB200'),('F-GBQH','Cessna 172N');
INSERT INTO tank(id,stock_ml) VALUES(1,NULL);
INSERT INTO settings VALUES('contacts','[]'),('site_draft','{}');
INSERT INTO settings(key,value)
SELECT 'environment','production'
WHERE NOT EXISTS(SELECT 1 FROM members)
 AND NOT EXISTS(SELECT 1 FROM legacy_roster)
 AND NOT EXISTS(SELECT 1 FROM sessions)
 AND NOT EXISTS(SELECT 1 FROM posts)
 AND NOT EXISTS(SELECT 1 FROM fuel)
 AND NOT EXISTS(SELECT 1 FROM documents)
 AND NOT EXISTS(SELECT 1 FROM audit)
 AND NOT EXISTS(SELECT 1 FROM rate_limits)
 AND NOT EXISTS(SELECT 1 FROM settings WHERE key NOT IN ('contacts','site_draft'))
 AND EXISTS(SELECT 1 FROM settings WHERE key='contacts' AND value='[]')
 AND EXISTS(SELECT 1 FROM settings WHERE key='site_draft' AND value='{}')
 AND EXISTS(SELECT 1 FROM tank WHERE id=1 AND stock_ml IS NULL)
 AND NOT EXISTS(SELECT 1 FROM aircraft WHERE status<>'unknown' OR coalesce(note,'')<>'')
ON CONFLICT(key) DO NOTHING;
SELECT
 (SELECT value FROM settings WHERE key='environment') AS environnement,
 (SELECT count(*) FROM sqlite_schema WHERE type='table' AND name NOT GLOB '_cf_*' AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_sql_*') AS tables_apam,
 (SELECT count(*) FROM sqlite_schema WHERE type='trigger' AND name IN ('fuel_validate','fuel_apply','fuel_no_delete','fuel_no_change','protect_last_admin')) AS protections,
 (SELECT count(*) FROM aircraft) AS avions,
 (SELECT count(*) FROM members) AS membres,
 (SELECT count(*) FROM sessions) AS sessions;
