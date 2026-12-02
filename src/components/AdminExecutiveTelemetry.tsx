import React from 'react';
import { HardDrive, Users, Images, ScanFace, Heart, Sparkles, MessageCircle } from 'lucide-react';
import { GlassCard } from '../design/components';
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
  camera_url?: string;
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
  const { lang } = useI18n();
  const isNe = lang === 'ne';

  const QUOTA_GB = 10;
  const QUOTA_MB = QUOTA_GB * 1024;

  const totalTier1MB = events.reduce((a, e) => a + (e.tier1_mb ?? e.photo_count * 1.5), 0);
  const totalHdMB = events.reduce((a, e) => a + (e.hd_mb ?? e.hd_count * 5.5), 0);
  const totalUsedMB = Math.round((totalTier1MB + totalHdMB) * 10) / 10;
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
  const totalFaces = events.reduce((a, e) => a + (e.faces_indexed || 0), 0);
  const totalHearts = events.reduce((a, e) => a + (e.hearts_count || 0), 0);

  const supportText = encodeURIComponent(
    'Namaste WedCam! I am inside my Couple Wedding Studio and would love quick assistance with my album.'
  );

  return (
    <div className="space-y-4" data-testid="ceo-executive-dashboard">
      {/* Row 1: Couple Wedding Package Space (10 GB) + Guest Turnout & Love */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <GlassCard className="lg:col-span-7 p-6 flex flex-col justify-between space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-[#C97A63]">
                <HardDrive className="w-4 h-4" />
                <span>{isNe ? 'विवाह एल्बम स्पेस' : 'Your Wedding Album Space'}</span>
              </div>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-[30px] font-bold tracking-[-0.03em]" data-testid="exec-gb-used">
                  {totalUsedMB} MB
                </span>
                <span className="text-[14px] text-[#86868B]" data-testid="couple-quota-summary">
                  {isNe
                    ? `प्रयोग भयो — तपाईंको विवाह प्याकेजमा समावेश १० GB मध्ये (${remainingGB} GB बाँकी)`
                    : `used of 10 GB included in your wedding package (${remainingGB} GB remaining)`}
                </span>
              </div>
            </div>
            <RadialGauge
              pct={storagePct}
              color={storagePct > 85 ? '#FF3B30' : '#C97A63'}
              size={84}
              stroke={8}
              label={`${storagePct}%`}
              sublabel={isNe ? 'प्रयोग' : 'Used'}
            />
          </div>

          <div className="space-y-2.5">
            <div className="w-full h-3.5 rounded-full bg-black/[0.06] dark:bg-white/[0.09] overflow-hidden flex p-0.5 gap-0.5">
              <div
                className="h-full rounded-l-full bg-[#C97A63] transition-all duration-500"
                style={{ width: `${Math.max(2, tier1Pct)}%` }}
                title={`Wedding Album Photos: ${Math.round(totalTier1MB)} MB`}
              />
              {totalHdMB > 0 && (
                <div
                  className="h-full bg-[#AF52DE] transition-all duration-500"
                  style={{ width: `${Math.max(1, hdPct)}%` }}
                  title={`HD Originals: ${Math.round(totalHdMB)} MB`}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-[12px]">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C97A63]" />
                  {isNe ? 'एल्बम फोटो' : 'Album Photos'} ({Math.round(totalTier1MB)} MB)
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#AF52DE]" />
                  {isNe ? 'HD ओरिजिनल' : 'HD Originals'} ({Math.round(totalHdMB)} MB)
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#86868B]">
                  <span className="w-2.5 h-2.5 rounded-full bg-black/15 dark:bg-white/20" />
                  {isNe ? 'बाँकी स्पेस' : 'Available'} ({remainingGB} GB)
                </span>
              </div>
              <span className="font-mono text-[#86868B]">{totalUsedMB} MB / 10 GB</span>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-5 p-6 flex items-center justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-[#34C759]">
              <Users className="w-4 h-4" />
              <span>{isNe ? 'पाहुना सहभागिता' : 'Family & Guests Joined'}</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-[32px] font-bold tracking-[-0.03em]" data-testid="exec-guest-participants">
                  {totalParticipants.toLocaleString()}
                </span>
                <span className="text-[13px] text-[#86868B]">
                  {isNe ? 'सक्रिय पाहुना' : 'active guests'}
                </span>
              </div>
              <p className="text-[12px] text-[#86868B] mt-0.5">
                {isNe
                  ? `${totalExpectedGuests.toLocaleString()} अपेक्षित पाहुनामध्ये`
                  : `Out of ${totalExpectedGuests.toLocaleString()} invited guests across your celebration`}
              </p>
            </div>
            <div className="flex items-center gap-4 pt-1 text-[12px] font-semibold">
              <span className="inline-flex items-center gap-1 text-[#FF2D55]">
                <Heart className="w-3.5 h-3.5 fill-[#FF2D55]" /> {totalHearts} {isNe ? 'माया' : 'Hearts'}
              </span>
              <span className="inline-flex items-center gap-1 text-[#AF52DE]">
                <Sparkles className="w-3.5 h-3.5" /> {totalBlessings} {isNe ? 'आशीर्वाद' : 'Blessings'}
              </span>
            </div>
          </div>

          <RadialGauge
            pct={participationPct}
            color="#34C759"
            size={104}
            stroke={10}
            label={`${participationPct}%`}
            sublabel={isNe ? 'सहभागिता' : 'Joined'}
          />
        </GlassCard>
      </div>

      {/* Row 2: Moments Captured + Ceremony Highlights + Concierge Support */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <GlassCard className="p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#FF9500]">
              <Images className="w-4 h-4" /> {isNe ? 'कैद गरिएका पलहरू' : 'Memories Captured'}
            </span>
            <span className="text-[12px] font-semibold text-[#86868B]">{totalHd} HD</span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-[28px] font-bold tracking-[-0.02em]" data-testid="exec-total-photos">
              {totalPhotos.toLocaleString()}
            </span>
            <span className="text-[12px] text-[#86868B]">
              {isNe ? 'कुल फोटोहरू' : 'shared photos'}
            </span>
          </div>
          <div className="space-y-1.5 text-[12px]">
            <div className="flex items-center justify-between">
              <span className="text-[#86868B]">{isNe ? 'एल्बममा लाइभ' : 'Published in Album'}</span>
              <span className="font-semibold text-[#34C759]">{totalPublished}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#86868B]">{isNe ? 'समीक्षाको पर्खाइमा' : 'Awaiting Your Review'}</span>
              <span className="font-semibold text-[#FF9500]">{totalPending}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#86868B]">{isNe ? 'सेल्फी खोज अनुहार' : 'Faces Ready for Selfie Search'}</span>
              <span className="font-semibold text-[#AF52DE]">{totalFaces}</span>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#AF52DE]">
              <ScanFace className="w-4 h-4" /> {isNe ? 'समारोह अनुसार' : 'Ceremony Breakdown'}
            </span>
            <span className="text-[11px] text-[#86868B]">{isNe ? 'लाइभ' : 'Live'}</span>
          </div>
          <div className="space-y-2 text-[12px]">
            {(['Party', 'Reception', 'Swayamvar', 'Mehendi'] as const).map((m) => {
              const found = moments.find((x) => x.moment === m)?.cnt || 0;
              const pct = totalPhotos > 0 ? Math.round((found / totalPhotos) * 100) : 0;
              return (
                <div key={m} className="space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[#86868B]">{m}</span>
                    <span className="font-medium">
                      {found} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                    <div className="h-full rounded-full bg-[#AF52DE]" style={{ width: `${Math.max(2, pct)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </GlassCard>

        <GlassCard className="p-5 space-y-3.5 flex flex-col justify-between bg-gradient-to-br from-[#FFF9F4] via-white to-[#FDF2EE] dark:from-[#1F1A17] dark:via-[#1C1C1E] dark:to-[#181416] border border-[#C97A63]/25">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#25D366]">
              <MessageCircle className="w-4 h-4" />
              <span>{isNe ? 'तुरुन्त सहायता' : 'Need Help?'}</span>
            </div>
            <h4 className="text-[16px] font-bold leading-snug">
              {isNe ? 'वेडक्याम सपोर्ट सधैँ साथमा छ' : 'WhatsApp WedCam Support'}
            </h4>
            <p className="text-[12px] text-[#6E6E73] dark:text-[#A1A1A6] leading-relaxed">
              {isNe
                ? 'QR कार्ड प्रिन्ट, प्रोजेक्टर वाल वा एल्बम सेटअपको लागि सिधै व्हाट्सएपमा म्यासेज गर्नुहोस्।'
                : 'Need help setting up QR table cards, projector wall, or HD downloads? Message our studio concierge directly.'}
            </p>
          </div>
          <a
            href={`https://wa.me/9779768530353?text=${supportText}`}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="couple-studio-whatsapp-support"
            className="min-h-[40px] px-4 rounded-xl bg-[#25D366] hover:bg-[#20BD5A] text-white text-[13px] font-bold flex items-center justify-center gap-2 transition no-underline shadow-xs"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp 9768530353</span>
          </a>
        </GlassCard>
      </div>
    </div>
  );
};
