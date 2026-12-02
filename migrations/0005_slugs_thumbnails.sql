ALTER TABLE events ADD COLUMN slug TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_events_slug ON events(slug);

CREATE TABLE IF NOT EXISTS media_thumbnails (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL,
  slug_key TEXT NOT NULL,
  title TEXT NOT NULL,
  image_data TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_media_thumbs_scope_key ON media_thumbnails(scope, slug_key);
