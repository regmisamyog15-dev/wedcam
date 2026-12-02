import React from 'react';
import { HardDrive, Users, Images, Heart, MessageSquareHeart } from 'lucide-react';
import { useI18n } from '../lib/i18n';

export interface AdminEventTelemetryItem {
  id: string;
  slug?: string | null;
  name: string;
  couple_names: string;
  event_date: string;
  gallery_state: string;
  auto_publish?: boolean;
  guest_count_expected: number;
  participants_active?: number;
  price_per_guest?: number;
  total_price_npr?: number;
  payment_confirmed?: boolean;
  test_mode?: boolean;
  photo_count: number;
  hd_count: number;
  tier1_bytes?: number;
  hd_bytes?: number;
  total_bytes?: number;
  tier1_mb?: number;
  hd_mb?: number;
  estimated_mb: number;
  published_count?: number;
  pending_count?: number;
  blur_count?: number;
  hidden_count?: number;
  faces_indexed?: number;
  hearts_count?: number;
  expires_at: string;
  guest_url: string;
  camera_url?: string;
  gallery_url: string;
  live_url: string;
  owner_url: string;
}

export interface TelemetryGuestItem {
  name: string;
  photo_count: number;
  published_count: number;
  hidden_count: number;
  hearts_count: number;
  last_upload_at?: string | null;
}

export interface TelemetryBlessingItem {
  id: string;
  event_id: string;
  author_name: string;
  message: string;
  theme?: string;
  tag?: string;
  hearts?: number;
  created_at: string;
}

export interface TelemetryAlbumItem {
  name: string;
  photo_count: number;
  published_count: number;
}

export interface StudioTelemetryData {
  package_quota_gb?: number;
  total_bytes?: number;
  tier1_bytes?: number;
  hd_bytes?: number;
  moments?: Array<{ moment: string; cnt: number }>;
  total_blessings?: number;
  guests?: TelemetryGuestItem[];
  blessings?: TelemetryBlessingItem[];
  albums?: TelemetryAlbumItem[];
}

export function formatStorageBytes(bytes: number): string {
  const safe = Math.max(0, bytes);
  if (safe === 0) return '0 KB';
  if (safe < 1024 * 1024) {
    return `${Math.max(1, Math.round(safe / 1024))} KB`;
  }
  if (safe < 1024 * 1024 * 1024) {
    return `${(safe / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(safe / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatStoragePercent(bytes: number, quotaBytes: number): string {
  if (bytes <= 0 || quotaBytes <= 0) return '0%';
  const raw = (bytes / quotaBytes) * 100;
  if (raw < 0.1) return '< 0.1%';
  if (raw < 10) return `${raw.toFixed(1)}%`;
  return `${Math.min(100, Math.round(raw))}%`;
}

export const AdminExecutiveTelemetry: React.FC<{
  events: AdminEventTelemetryItem[];
  telemetry?: StudioTelemetryData;
  totalBlessings: number;
  totalPhotosOverride?: number;
  publishedPhotosOverride?: number;
  pendingPhotosOverride?: number;
  totalHeartsOverride?: number;
}> = ({
  events,
  telemetry,
  totalBlessings,
  totalPhotosOverride,
  publishedPhotosOverride,
  pendingPhotosOverride,
  totalHeartsOverride
}) => {
  const { lang } = useI18n();
  const isNe = lang === 'ne';

  const quotaGb = telemetry?.package_quota_gb || 10;
  const quotaBytes = quotaGb * 1024 * 1024 * 1024;

  // Prefer exact byte totals from photo_blobs; fall back gracefully to event estimated_mb
  const fallbackTotalBytes = Math.round(
    events.reduce((sum, ev) => sum + (ev.total_bytes ?? ev.estimated_mb * 1024 * 1024), 0)
  );
  const fallbackTier1Bytes = Math.round(
    events.reduce((sum, ev) => sum + (ev.tier1_bytes ?? (ev.tier1_mb ?? ev.estimated_mb) * 1024 * 1024), 0)
  );
  const fallbackHdBytes = Math.round(
    events.reduce((sum, ev) => sum + (ev.hd_bytes ?? (ev.hd_mb ?? 0) * 1024 * 1024), 0)
  );

  const totalBytes = Math.max(0, telemetry?.total_bytes ?? fallbackTotalBytes);
  const tier1Bytes = Math.max(0, telemetry?.tier1_bytes ?? fallbackTier1Bytes);
  const hdBytes = Math.max(0, telemetry?.hd_bytes ?? fallbackHdBytes);

  const usedLabel = formatStorageBytes(totalBytes);
  const tier1Label = formatStorageBytes(tier1Bytes);
  const hdLabel = formatStorageBytes(hdBytes);
  const remainingBytes = Math.max(0, quotaBytes - totalBytes);
  const remainingGbLabel = (remainingBytes / (1024 * 1024 * 1024)).toFixed(2);
  const pctLabel = formatStoragePercent(totalBytes, quotaBytes);

  const rawTier1Pct = quotaBytes > 0 ? (tier1Bytes / quotaBytes) * 100 : 0;
  const rawHdPct = quotaBytes > 0 ? (hdBytes / quotaBytes) * 100 : 0;
  const tier1BarPct = tier1Bytes > 0 ? Math.max(1.2, Math.min(100, rawTier1Pct)) : 0;
  const hdBarPct = hdBytes > 0 ? Math.max(1.0, Math.min(100 - tier1BarPct, rawHdPct)) : 0;

  const totalPhotos =
    totalPhotosOverride ?? events.reduce((sum, ev) => sum + ev.photo_count, 0);
  const totalPublished =
    publishedPhotosOverride ?? events.reduce((sum, ev) => sum + (ev.published_count || 0), 0);
  const totalPending =
    pendingPhotosOverride ?? events.reduce((sum, ev) => sum + (ev.pending_count || 0), 0);
  const totalHearts =
    totalHeartsOverride ?? events.reduce((sum, ev) => sum + (ev.hearts_count || 0), 0);
  const totalGuests =
    telemetry?.guests !== undefined
      ? telemetry.guests.length
      : events.reduce((sum, ev) => sum + (ev.participants_active || 0), 0);

  return (
    <div className="space-y-3.5" data-testid="ceo-executive-dashboard">
      {/* 4 Crisp Apple HIG KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.06em] text-[#86868B]">
            <span>{isNe ? 'फोटोहरू' : 'Photos'}</span>
            <Images className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#2997FF]" />
          </div>
          <p
            className="text-[28px] font-semibold tracking-[-0.025em] leading-tight mt-1.5 tabular-nums text-[#1D1D1F] dark:text-white"
            data-testid="exec-total-photos"
          >
            {totalPhotos.toLocaleString()}
          </p>
          <p className="text-[11.5px] text-[#86868B] mt-0.5 tabular-nums">
            {isNe
              ? `${totalPublished} लाइभ · ${totalPending} पर्खाइमा`
              : `${totalPublished} live · ${totalPending} pending`}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.06em] text-[#86868B]">
            <span>{isNe ? 'कुल पाहुना' : 'Total Guests'}</span>
            <Users className="w-3.5 h-3.5 text-[#34C759]" />
          </div>
          <p
            className="text-[28px] font-semibold tracking-[-0.025em] leading-tight mt-1.5 tabular-nums text-[#1D1D1F] dark:text-white"
            data-testid="exec-guest-participants"
          >
            {totalGuests.toLocaleString()}
          </p>
          <p className="text-[11.5px] text-[#86868B] mt-0.5">
            {isNe ? 'फोटो पठाउने पाहुनाहरू' : 'sharing memories'}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.06em] text-[#86868B]">
            <span>{isNe ? 'आशीर्वाद' : 'Blessings'}</span>
            <MessageSquareHeart className="w-3.5 h-3.5 text-[#AF52DE]" />
          </div>
          <p className="text-[28px] font-semibold tracking-[-0.025em] leading-tight mt-1.5 tabular-nums text-[#1D1D1F] dark:text-white">
            {totalBlessings.toLocaleString()}
          </p>
          <p className="text-[11.5px] text-[#86868B] mt-0.5">
            {isNe ? 'शुभकामना सन्देशहरू' : 'guestbook notes'}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.06em] text-[#86868B]">
            <span>{isNe ? 'माया' : 'Hearts'}</span>
            <Heart className="w-3.5 h-3.5 text-[#FF2D55] fill-[#FF2D55]" />
          </div>
          <p className="text-[28px] font-semibold tracking-[-0.025em] leading-tight mt-1.5 tabular-nums text-[#1D1D1F] dark:text-white">
            {totalHearts.toLocaleString()}
          </p>
          <p className="text-[11.5px] text-[#86868B] mt-0.5">
            {isNe ? 'फोटो प्रतिक्रिया' : 'photo reactions'}
          </p>
        </div>
      </div>

      {/* Apple iCloud-Style Exact Album Space Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] p-4 sm:p-5 space-y-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#1D1D1F] dark:text-white">
              <HardDrive className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#2997FF]" />
              <span>{isNe ? 'एल्बम स्पेस' : 'Album Space'}</span>
            </span>
            <span
              className="text-[15px] font-semibold tabular-nums text-[#1D1D1F] dark:text-white"
              data-testid="exec-gb-used"
            >
              {usedLabel}
            </span>
            <span
              className="text-[12.5px] text-[#86868B] tabular-nums"
              data-testid="couple-quota-summary"
            >
              {isNe
                ? `प्रयोग (${quotaGb} GB समावेश · ${remainingGbLabel} GB बाँकी)`
                : `of ${quotaGb} GB included · ${remainingGbLabel} GB available`}
            </span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.09] text-[11px] font-semibold tabular-nums text-[#6E6E73] dark:text-[#A1A1A6]">
            {pctLabel} {isNe ? 'प्रयोग' : 'used'}
          </span>
        </div>

        {/* Segmented Storage Bar */}
        <div className="w-full h-2.5 rounded-full bg-black/[0.06] dark:bg-white/[0.09] overflow-hidden flex gap-0.5 p-[1.5px]">
          {tier1BarPct > 0 && (
            <div
              className="h-full rounded-full bg-[#0071E3] transition-all duration-500"
              style={{ width: `${tier1BarPct}%` }}
              title={`Album Photos: ${tier1Label}`}
            />
          )}
          {hdBarPct > 0 && (
            <div
              className="h-full rounded-full bg-[#AF52DE] transition-all duration-500"
              style={{ width: `${hdBarPct}%` }}
              title={`HD Originals: ${hdLabel}`}
            />
          )}
        </div>

        {/* Clean Matching Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#6E6E73] dark:text-[#A1A1A6] tabular-nums">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#0071E3]" />
              {isNe ? 'एल्बम फोटो' : 'Photos'} ({tier1Label})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#AF52DE]" />
              {isNe ? 'HD ओरिजिनल' : 'HD Originals'} ({hdLabel})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-black/15 dark:bg-white/25" />
              {isNe ? 'बाँकी' : 'Available'} ({remainingGbLabel} GB)
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#86868B]">
            {usedLabel} / {quotaGb} GB
          </span>
        </div>
      </div>
    </div>
  );
};
