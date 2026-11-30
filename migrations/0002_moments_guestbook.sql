-- 0002_moments_guestbook.sql: Adds multi-ceremony moments, photo hearts, captions, and digital guestbook blessings

ALTER TABLE photos ADD COLUMN moment TEXT NOT NULL DEFAULT 'Reception';
ALTER TABLE photos ADD COLUMN caption TEXT NOT NULL DEFAULT '';
ALTER TABLE photos ADD COLUMN hearts INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_photos_event_moment ON photos(event_id, moment);

CREATE TABLE IF NOT EXISTS guestbook (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_guestbook_event_id ON guestbook(event_id);
