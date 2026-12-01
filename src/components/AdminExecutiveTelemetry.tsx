import React from 'react';
import { HardDrive, Users, Images, TrendingUp, ScanFace, Heart, Sparkles } from 'lucide-react';
import { GlassCard } from '../design/components';

export interface AdminEventTelemetryItem {
  id: string;
  name: string;
  couple_names: string;
  event_date: string;
  gallery_state: string;
  guest_count_expected: number;
  participants_active?: number;
  price_per_guest: number;
  total_price_npr: number;
  payment_confirmed: boolean;
  test_mode: boolean;
  photo_count: number;
  hd_count: number;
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
  gallery_url: string;
  live_url: string;
  owner_url: string;
}

const RadialGauge: React.FC<{
  pct: number;
  color: string;
  size?: number;
  stroke?: number;
  label: string;
  sublabel: string;
}> = ({ pct, color, size = 104, stroke = 10, label, sublabel }) => {
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-black/[0.06] dark:text-white/[0.08]"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[18px] font-bold tracking-tight leading-none">{label}</span>
        <span className="text-[10px] font-medium text-[#86868B] mt-0.5">{sublabel}</span>
      </div>
    </div>
  );
};

export const AdminExecutiveTelemetry: React.FC<{
  events: AdminEventTelemetryItem[];
  moments: Array<{ moment: string; cnt: number }>;
  totalBlessings: number;
}> = ({ events, moments, totalBlessings }) => {
  const QUOTA_GB = 10.0; // Studio Vault allocation per studio tier
  const QUOTA_MB = QUOTA_GB * 1024;

  const totalTier1MB = events.reduce((a, e) => a + (e.tier1_mb ?? e.photo_count * 1.5), 0);
  const totalHdMB = events.reduce((a, e) => a + (e.hd_mb ?? e.hd_count * 5.5), 0);
  const totalUsedMB = Math.round((totalTier1MB + totalHdMB) * 10) / 10;
  const usedGB = (totalUsedMB / 1024).toFixed(2);
  const remainingGB = Math.max(0, QUOTA_GB - totalUsedMB / 1024).toFixed(2);
  const storagePct = Math.min(100, Math.round((totalUsedMB / QUOTA_MB) * 100));
  const tier1Pct = Math.min(100, (totalTier1MB / QUOTA_MB) * 100);
  const hdPct = Math.min(100 - tier1Pct, (totalHdMB / QUOTA_MB) * 100);

  const totalExpectedGuests = events.reduce((a, e) => a + (e.guest_count_expected || 0), 0);
  const totalParticipants = events.reduce((a, e) => a + (e.participants_active || 0), 0);
  const participationPct =
    totalExpectedGuests > 0 ? Math.min(100, Math.round((totalParticipants / totalExpectedGuests) * 100)) : 0;

  const totalPhotos = events.reduce((a, e) => a + e.photo_count, 0);
  const totalHd = events.reduce((a, e) => a + e.hd_count, 0);
  const totalPublished = events.reduce((a, e) => a + (e.published_count || 0), 0);
  const totalPending = events.reduce((a, e) => a + (e.pending_count || 0), 0);
  const totalBlur = events.reduce((a, e) => a + (e.blur_count || 0), 0);
  const totalFaces = events.reduce((a, e) => a + (e.faces_indexed || 0), 0);
  const totalHearts = events.reduce((a, e) => a + (e.hearts_count || 0), 0);

  const confirmedRevenue = events
    .filter((e) => e.payment_confirmed)
    .reduce((a, e) => a + e.total_price_npr, 0);
  const pipelineRevenue = events
    .filter((e) => !e.payment_confirmed)
    .reduce((a, e) => a + e.total_price_npr, 0);
  const totalPipeline = confirmedRevenue + pipelineRevenue;
  const revenuePct = totalPipeline > 0 ? Math.round((confirmedRevenue / totalPipeline) * 100) : 0;

  return (
    <div className="space-y-4" data-testid="ceo-executive-dashboard">
      {/* Row 1: Studio Vault Storage Segmented Bar + Guest Participation Ring */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Apple macOS/iCloud Style Storage Card (7 cols) */}
        <GlassCard className="lg:col-span-7 p-6 flex flex-col justify-between space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-[#0071E3] dark:text-[#2997FF]">
                <HardDrive className="w-4 h-4" />
                <span>Private Vault Storage Telemetry</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-[32px] font-bold tracking-[-0.03em]" data-testid="exec-gb-used">
                  {usedGB} GB
                </span>
                <span className="text-[14px] text-[#86868B]">
                  used • <strong className="text-[#1D1D1F] dark:text-white">{remainingGB} GB remaining</strong> of {QUOTA_GB} GB Studio Vault
                </span>
              </div>
            </div>
            <RadialGauge
              pct={storagePct}
              color={storagePct > 85 ? '#FF3B30' : '#0071E3'}
              size={84}
              stroke={8}
              label={`${storagePct}%`}
              sublabel="Capacity"
            />
          </div>

          {/* Multi-Segment Apple iCloud Storage Bar */}
          <div className="space-y-2.5">
            <div className="w-full h-3.5 rounded-full bg-black/[0.06] dark:bg-white/[0.09] overflow-hidden flex p-0.5 gap-0.5">
              <div
                className="h-full rounded-l-full bg-[#0071E3] transition-all duration-500"
                style={{ width: `${Math.max(2, tier1Pct)}%` }}
                title={`Tier 1 Event Copies: ${Math.round(totalTier1MB)} MB`}
              />
              {totalHdMB > 0 && (
                <div
                  className="h-full bg-[#AF52DE] transition-all duration-500"
                  style={{ width: `${Math.max(1, hdPct)}%` }}
                  title={`Tier 2 HD Originals: ${Math.round(totalHdMB)} MB`}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-[12px]">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0071E3]" />
                  Event Copies ({Math.round(totalTier1MB)} MB)
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#AF52DE]" />
                  HD Originals ({Math.round(totalHdMB)} MB)
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#86868B]">
                  <span className="w-2.5 h-2.5 rounded-full bg-black/15 dark:bg-white/20" />
                  Available ({remainingGB} GB)
                </span>
              </div>
              <span className="font-mono text-[#86868B]">{totalUsedMB} MB / {QUOTA_MB} MB</span>
            </div>
          </div>
        </GlassCard>

        {/* Guest Participation & Engagement Ring Card (5 cols) */}
        <GlassCard className="lg:col-span-5 p-6 flex items-center justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-[#34C759]">
              <Users className="w-4 h-4" />
              <span>Guest Participation</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-[32px] font-bold tracking-[-0.03em]" data-testid="exec-guest-participants">
                  {totalParticipants.toLocaleString()}
                </span>
                <span className="text-[13px] text-[#86868B]">active guests</span>
              </div>
              <p className="text-[12px] text-[#86868B] mt-0.5">
                Out of {totalExpectedGuests.toLocaleString()} expected attendees across {events.length} weddings
              </p>
            </div>
            <div className="flex items-center gap-4 pt-1 text-[12px] font-semibold">
              <span className="inline-flex items-center gap-1 text-[#FF2D55]">
                <Heart className="w-3.5 h-3.5 fill-[#FF2D55]" /> {totalHearts} Hearts
              </span>
              <span className="inline-flex items-center gap-1 text-[#AF52DE]">
                <Sparkles className="w-3.5 h-3.5" /> {totalBlessings} Blessings
              </span>
            </div>
          </div>

          <RadialGauge
            pct={participationPct}
            color="#34C759"
            size={104}
            stroke={10}
            label={`${participationPct}%`}
            sublabel="Turnout"
          />
        </GlassCard>
      </div>

      {/* Row 2: Photo Curation Funnel + Face Index + Revenue Pipeline */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Photo Volume & Curation Health */}
        <GlassCard className="p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#FF9500]">
              <Images className="w-4 h-4" /> Photo Curation Funnel
            </span>
            <span className="text-[12px] font-semibold text-[#86868B]">{totalHd} HD</span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-[28px] font-bold tracking-[-0.02em]" data-testid="exec-total-photos">
              {totalPhotos.toLocaleString()}
            </span>
            <span className="text-[12px] text-[#86868B]">
              {events.length > 0 ? Math.round(totalPhotos / events.length) : 0} avg / wedding
            </span>
          </div>
          <div className="space-y-1.5 text-[12px]">
            <div className="flex items-center justify-between">
              <span className="text-[#86868B]">Published Live</span>
              <span className="font-semibold text-[#34C759]">{totalPublished}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#86868B]">Awaiting Curation</span>
              <span className="font-semibold text-[#FF9500]">{totalPending}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#86868B]">Laplacian Blur Auto-Caught</span>
              <span className="font-semibold text-[#FF3B30]">{totalBlur}</span>
            </div>
          </div>
        </GlassCard>

        {/* AI Face Search & Ceremony Breakdown */}
        <GlassCard className="p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#AF52DE]">
              <ScanFace className="w-4 h-4" /> Face Index &amp; Moments
            </span>
            <span className="text-[11px] font-mono text-[#86868B]">128-d int8</span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-[28px] font-bold tracking-[-0.02em]">{totalFaces.toLocaleString()}</span>
            <span className="text-[12px] text-[#86868B]">faces indexed</span>
          </div>
          <div className="space-y-1.5 text-[12px]">
            {(['Reception', 'Swayamvar', 'Mehendi'] as const).map((m) => {
              const found = moments.find((x) => x.moment === m)?.cnt || 0;
              const pct = totalPhotos > 0 ? Math.round((found / totalPhotos) * 100) : 0;
              return (
                <div key={m} className="space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[#86868B]">{m}</span>
                    <span className="font-medium">{found} ({pct}%)</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                    <div className="h-full rounded-full bg-[#AF52DE]" style={{ width: `${Math.max(2, pct)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>

        {/* Financial & Revenue Pipeline */}
        <GlassCard className="p-5 space-y-3.5 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#34C759]">
                <TrendingUp className="w-4 h-4" /> Revenue Pipeline
              </span>
              <span className="text-[12px] font-semibold text-[#34C759]">{revenuePct}% Collected</span>
            </div>
            <div>
              <span className="text-[28px] font-bold tracking-[-0.02em] text-[#34C759]">
                NPR {confirmedRevenue.toLocaleString()}
              </span>
              <p className="text-[12px] text-[#86868B] mt-0.5">
                Confirmed • NPR {pipelineRevenue.toLocaleString()} in pending/trial pipeline
              </p>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08] text-[12px]">
            <div className="flex items-center justify-between">
              <span className="text-[#86868B]">Paid Weddings</span>
              <span className="font-semibold">{events.filter((e) => e.payment_confirmed).length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#86868B]">Trial / Test Mode Active</span>
              <span className="font-semibold text-[#0071E3]">{events.filter((e) => e.test_mode).length}</span>
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
