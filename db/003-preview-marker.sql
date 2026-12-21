-- Apply only to the newly created, empty apam-v4-preview database.
-- No existing membership, publication, document, or fuel record is touched.
-- A non-empty or already-marked production database cannot be certified as preview.
INSERT INTO settings(key,value)
SELECT 'environment','preview'
WHERE NOT EXISTS(SELECT 1 FROM members)
  AND NOT EXISTS(SELECT 1 FROM posts)
  AND NOT EXISTS(SELECT 1 FROM fuel)
  AND NOT EXISTS(SELECT 1 FROM documents)
  AND NOT EXISTS(SELECT 1 FROM audit)
ON CONFLICT(key) DO NOTHING;
