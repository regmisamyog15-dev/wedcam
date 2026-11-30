-- 0001_init.sql: Initial schema for "Every Guest Is a Photographer"
-- All IDs are random 128-bit hex (32 chars) or UUIDs.

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  couple_names TEXT NOT NULL,
  event_date TEXT NOT NULL,
  owner_key_hash TEXT NOT NULL,
  token_secret TEXT NOT NULL,
  gallery_state TEXT NOT NULL DEFAULT 'collecting' CHECK (gallery_state IN ('collecting', 'published')),
  auto_publish INTEGER NOT NULL DEFAULT 0,
  filter_enabled INTEGER NOT NULL DEFAULT 1,
  face_search_enabled INTEGER NOT NULL DEFAULT 1,
  hd_enabled INTEGER NOT NULL DEFAULT 1,
  guest_count_expected INTEGER NOT NULL DEFAULT 100,
  price_per_guest REAL NOT NULL DEFAULT 25.0,
  payment_confirmed INTEGER NOT NULL DEFAULT 0,
  test_mode INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  client_id TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  thumb_key TEXT NOT NULL,
  hd_key TEXT,
  hd_status TEXT NOT NULL DEFAULT 'none' CHECK (hd_status IN ('none', 'pending', 'done')),
  width INTEGER NOT NULL DEFAULT 0,
  height INTEGER NOT NULL DEFAULT 0,
  content_hash TEXT NOT NULL DEFAULT '',
  captured_at TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'camera' CHECK (source IN ('camera', 'gallery')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'published', 'hidden', 'rejected_blur', 'deleted')),
  blur_score REAL NOT NULL DEFAULT 0.0,
  uploader_name TEXT NOT NULL,
  session_id TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(event_id, client_id)
);

CREATE INDEX IF NOT EXISTS idx_photos_event_id ON photos(event_id);
CREATE INDEX IF NOT EXISTS idx_photos_event_status ON photos(event_id, status);
CREATE INDEX IF NOT EXISTS idx_photos_event_uploader ON photos(event_id, uploader_name);

CREATE TABLE IF NOT EXISTS faces (
  id TEXT PRIMARY KEY,
  photo_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  embedding BLOB NOT NULL,
  box_json TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_faces_event_id ON faces(event_id);
CREATE INDEX IF NOT EXISTS idx_faces_photo_id ON faces(photo_id);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  consent_face INTEGER NOT NULL DEFAULT 0,
  upload_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_event_id ON sessions(event_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
