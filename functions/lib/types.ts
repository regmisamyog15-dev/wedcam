export interface Env {
  DB: D1Database;
  BUCKET?: R2Bucket;
  ADMIN_KEY?: string;
  APP_SECRET?: string;
  ELEVENLABS_API_KEY?: string;
  ELEVENLABS_VOICE_ID?: string;
}

export type PagesContext = EventContext<Env, string, Record<string, unknown>>;

export interface EventRow {
  id: string;
  slug?: string | null;
  name: string;
  couple_names: string;
  event_date: string;
  owner_key_hash: string;
  token_secret: string;
  gallery_state: 'collecting' | 'published';
  auto_publish: number;
  filter_enabled: number;
  face_search_enabled: number;
  hd_enabled: number;
  guest_count_expected: number;
  price_per_guest: number;
  payment_confirmed: number;
  test_mode: number;
  created_at: string;
  expires_at: string;
  custom_tags?: string | null;
  custom_album_title?: string | null;
  event_type?: 'wedding' | 'party' | null;
}

export interface PhotoRow {
  id: string;
  event_id: string;
  client_id: string;
  r2_key: string;
  thumb_key: string;
  hd_key: string | null;
  hd_status: 'none' | 'pending' | 'done';
  width: number;
  height: number;
  content_hash: string;
  captured_at: string;
  source: 'camera' | 'gallery';
  status: 'pending' | 'published' | 'hidden' | 'rejected_blur' | 'deleted';
  blur_score: number;
  uploader_name: string;
  session_id: string | null;
  created_at: string;
  moment?: string;
  caption?: string;
  hearts?: number;
  media_type?: 'image' | 'video';
  content_type?: string;
}

export interface GuestbookRow {
  id: string;
  event_id: string;
  author_name: string;
  message: string;
  theme?: string;
  tag?: string;
  hearts?: number;
  created_at: string;
}

export interface MediaThumbnailRow {
  id: string;
  scope: string;
  slug_key: string;
  title: string;
  image_data: string;
  updated_at: string;
}
