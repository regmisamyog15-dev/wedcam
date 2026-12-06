-- 0006_tags_videos.sql: Owner-verified custom tags (max 3), custom album title, event type (wedding|party), and high-quality video uploads
ALTER TABLE events ADD COLUMN custom_tags TEXT DEFAULT '[]';
ALTER TABLE events ADD COLUMN custom_album_title TEXT DEFAULT 'Untitled';
ALTER TABLE events ADD COLUMN event_type TEXT DEFAULT 'wedding';
ALTER TABLE photos ADD COLUMN media_type TEXT DEFAULT 'image';
ALTER TABLE photos ADD COLUMN content_type TEXT DEFAULT 'image/jpeg';
