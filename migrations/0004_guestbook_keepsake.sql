-- 0004_guestbook_keepsake.sql: Eternal Blessings keepsake theme, memory tag, and love counter
ALTER TABLE guestbook ADD COLUMN theme TEXT NOT NULL DEFAULT 'heirloom';
ALTER TABLE guestbook ADD COLUMN tag TEXT NOT NULL DEFAULT 'Eternal Blessing';
ALTER TABLE guestbook ADD COLUMN hearts INTEGER NOT NULL DEFAULT 0;
