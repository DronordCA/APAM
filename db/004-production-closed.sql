-- Base D1 de production NEUVE, après 001.sql et sans 003-preview-marker.sql.
-- Une base existante ou de test ne doit jamais être convertie en production.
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
