-- 0003_blob_fallback.sql: D1 binary fallback storage when R2 BUCKET is not attached (free-tier Pages deploy)

CREATE TABLE IF NOT EXISTS photo_blobs (
  key TEXT PRIMARY KEY,
  content_type TEXT NOT NULL,
  data BLOB NOT NULL,
  created_at TEXT NOT NULL
);
